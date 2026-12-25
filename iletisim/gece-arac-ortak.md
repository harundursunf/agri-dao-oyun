# Araç sohbeti: yedi ajanın ortak dosyası (2026-12-25 gecesi)

Önce bunu, sonra iletisim/gece-kurallari.md ve .claude/skills/rota-agri/SKILL.md dosyasını oku. Harun uyuyor: soru sorma, karar ver, raporuna yaz.

## Hedef
Rota Ağrı (three.js sürüş oyunu, ornek/ klasörü, derleme yok) için kasalı yük kamyonu ('kamyon'), gerçekçi şehirler arası otobüs ('otobus') ve bir boks köşesi. Ölçüt: oyundaki en iyi araçlar, ornek/arac-luks.js ve ornek/arac-makam.js. Harun kabindeki en küçük boşluğu, havada duran parçayı, kopuk eli fark ediyor. Gerçek marka, logo, model adı yok.

## Kim ne yazar (yalnız kendi dosyana yaz)
| Ajan | Dosyalar |
|---|---|
| 1 kamyon | ornek/arac-kamyon.js (yeni) |
| 2 yük | ornek/arac-kamyon-yuk.js, ornek/yuk.js |
| 3 otobüs dışı | ornek/arac-otobus.js, ornek/otobus-olcu.js, ornek/otobus-onizleme.html |
| 4 otobüs içi | ornek/otobus-ic.js (yeni), ornek/otobus-kokpit.js |
| 5 sefer | ornek/otobus-sefer.js (yeni) |
| 6 boks | ornek/boks-*.js (yeni), ornek/glb-karakter.js, ornek/kipler/yaya.js (yalnız boks satırları) |
| 7 denetim | araclar/agir-*.mjs, araclar/otobus-gonder.sh (yeni); oyun dosyası değiştirmez, bulgusunu yazar |
| Ana sohbet | araclar-modeller.js, arac-surus.js, arac-ses.js, yol-temasi.js, ekonomi.js, garaj.js, kipler/arac.js, ornek.js bağlantıları, commit, dal gönderme |

Başka dosyada değişiklik gerekiyorsa raporuna "ana sohbet şunu eklesin: dosya, satır, kod" diye yaz. git checkout/restore/stash/reset/clean/commit/push YOK. Çalışma ağacında başkalarının süren işi var, dokunma. Dosyayı biçimlendirme, satır sonunu değiştirme (bazıları CRLF). Kod yorumları Türkçe, kısa.

## Bilgisayarı yormama (7,4 GB bellek, boşta ~0,9)
- Tarayıcı ve oyun açma. Node/python çalıştıran HER komutu sıra betiğiyle koş: `sh "C:/Users/harun/AppData/Local/Temp/claude/s/338689844323/scratchpad/agir.sh" node …` (Bash aracı; tek komut koşar, bellek azsa bekler; 75/76 ile çıkarsa birkaç dakika kod yazıp yeniden dene). Bash zaman aşımını 600000 ver. Dosya okumak, grep, sed serbest.
- Görüntüyü çok açma: önce sayı (üçgen, boşluk), sonra gereken bir iki görünüş. Aynı görünüşü boş yere yeniden çizme.

## Araçlar (tarayıcısız)
- `node araclar/arac-ciz.mjs <dosya | tur:ad> <çıktı öneki> <görünüşler> [mobil|sade] [yük]` → PNG. Görünüş: on arka yan yansag ust onduz arkaduz onyakin kabin kabinasagi kabin:<sağa°>:<aşağı°> ya da `x;y;z;bx;by;bz;açı`. Çıktıyı ciktilar/gece/ altına koy. Çizim ve üçgen sayısını da yazar. Sınırları: tuval dokuları beyaz çıkar, gölge yok, ışık yaklaşık.
- `node araclar/arac-bosluk.mjs <dosya | tur:ad> [mobil]`: kabinde boşluk denetimi (gözden altı yön). Adı içinde "boya", "plaka" geçen ağlar "dışarısı" sayılır, saydam olmayan her şey "içerisi"; betiği okuyup ağ adlarını buna göre ver (dış boyalı gövde: *_boya, cam: *_cam, iç: *_ic).
- `node --check dosya.js` sözdizimi (bunu da sırayla koş).

## Araç modeli sözleşmesi
arac-pikap.js en yakın örnek: aynı yapıyı izle (Yigin, icMekanKur, ayrintiMalzemesi, tekerMalzemesi ile tek InstancedMesh teker, ortamBagla, lambaMalzemesiKur). Dönen nesne: grup, tekerler, onlar, tekerNoktalari, tekerYaricap, tekerOfsetAyarla, direksiyon, ibreler{hiz,devir,vites}, kabinGoz(v), icGorunum(acik), kollariGuncelle, aynalar, farNoktalari, stopNoktalari, surusAyar, renkAyarla, plakaAyarla, lambalar(durum), farlar(gece). Hangi alanın neye yaradığı: kabin.js, kipler/arac.js, arac-isiklari.js, teker-temas.js, glb-surucu.js, arac-ic-kur.js.
- Eksenler: +Z ileri, +X sol (sürücü), +Y yukarı, lastik altı y = 0, iki dingilin ortası z ≈ 0.
- Bütçe: masaüstü en çok 12 çizim; mobil ({ mobil: true }) en çok 40 bin üçgen ve 12 çizim. Masaüstünde 110 bin üçgeni geçme. Yeni ışık yok.
- Gövde tek yüzlüdür; kabinin içine bakan her yüz ayrıca kaplanır. Eller direksiyonu tutar (glb-surucu.js; kabin gözü, simidin yeri ve eğimi, yarıçapı ona göre).
- onBeforeCompile değişirse customProgramCacheKey de değişir.

### Kamyon
Kabin üstü motorlu (düz burunlu), tek kabin, orta boy, ~7 m. Tampon z ≈ 3.0, kabin z 1.2…3.0, ön dingil z = 1.95, arka dingil z = −1.95 (çift teker), teker yarıçapı 0.42. Kasa içi: arac-kamyon-yuk.js KAMYON_KASA (ölçü sabit; arac-kamyon.js bunu içe aktarır ve kasayı ona göre çizer).
Yük sözleşmesi (Hikâye sohbeti de kullanır): model.yukKoy({ tur: 'saman', adet }) → konan adet; model.yukBosalt(); model.yukDurum() → { tur, adet, kapasite } | null. arac-kamyon-yuk.js: `kamyonYukKur({ grup, mobil }) → { yukKoy, yukBosalt, yukDurum }`; arac-kamyon.js bunu çağırıp modele ekler (sade modelde de çalışır).

### Otobüs
Ortak ölçü: ornek/otobus-olcu.js (OLCU, onYuz). Sayıları değiştirmek gerekirse yalnız ajan 3 değiştirir, ajan 4'e SendMessage ile bildirir.
arac-otobus.js içi kendisi çizmez, ajan 4'ün modülünü çağırır:
`otobusIcKur({ mobil, sade, grup, lamba, uSabit, hat, tur: 'otobus' }) → { direksiyon, ibreler, kabinGoz, icGorunum, kollariGuncelle, aynalar, koltuklar, yolcuAyarla(n), kapiDurum(t), degis(alan, deger), malzemeler, cizim }` (ağlarını grup'a kendisi ekler, en çok 5 çizim).
Dışı en çok 7 çizim. Dış: gövde, camlar, kapı kanatları (iç yüzleriyle), direklerin dışı, aynaların gövdesi, tekerler, lambalar. İç: camların altındaki ve arasındaki iç kaplama, direklerin iç yüzü, tavan, taban, basamaklar, arka duvar, ön konsol (ön cama kadar), koltuklar, perdeler, raf, sürücü bölmesi, ayna yansıması.
Eski sözleşme korunur: kapi {x,z}, kapiAc(t), bagajAc(t), koltuklar, yolcuAyarla(n), hatAyarla(yazi), R. sec.ic === false iken null dönmesi kalkmaz (trafik ve otogarlar kısa sade gövdeyi kullanıyor).

## Rapor
İş bitince kısa yaz: ne yaptın, dosyalar, sayılar (çizim, üçgen, boşluk), neyi doğruladın, neyi doğrulamadın, ana sohbetten istediğin satırlar, bilinen kusurlar. Kod yapıştırma.

## Ortak mola (Harun istedi: "her 1 saate 20 dk mola, PC dinlensin")
02:25–02:45, 03:45–04:05, 05:05–05:25, 06:25–06:45. Mola başlayınca işini bırak ve `sh "C:/Users/harun/AppData/Local/Temp/claude/s/338689844323/scratchpad/mola.sh"` koş (Bash zaman aşımı 600000); "YENİDEN ÇAĞIR" derse yeniden koş; "devam" deyince kaldığın yerden sürdür. Sıra betiği molada kendiliğinden bekler (77 ile çıkarsa yeniden dene). Saati ara sıra `date +%T` ile denetle.
Harun'un yatarken son sözü: "çok dikkatli ol, bozma farklı yerleri." Yalnız kendi dosyana yaz.
