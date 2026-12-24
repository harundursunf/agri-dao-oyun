# Diyadin'in büyük yerleri: ortak kurallar (yapı modülü yazan ajanlar)

Önce oku: `AGENTS.md`, `.claude/skills/rota-agri/SKILL.md`, `araclar/ilce/KILAVUZ.md` 3c, `araclar/ilce/diyadin/KAYNAKLAR.md`, `ciktilar/ilce-video/diyadin/VIDEO-NOTLARI.md`. Örnek modüller: `ornek/taslicay-kiyi.js`, `ornek/taslicay-nehir.js`, `ornek/taslicay-carsi.js`, `ornek/taslicay-kamu.js`.

## Sınırlar

- Yalnız sana adıyla verilen dosyalara yaz. `ornek/ilce.js`, `giris.js`, `isik-havuzu.js` ve başka ortak dosya yok; onları yönetici en son bağlar. Ortak dosyada hata görürsen düzeltme, raporda yaz.
- git komutu yok, başka ajan açma, bu bilgisayarda tarayıcı ya da oyun sunucusu açma.
- Görüntü almak için tek yol (GitHub'da koşar, resmi buraya indirir, 1–2 dakika):
  `node araclar/diyadin-uzak.mjs "node araclar/diyadin-studyo.mjs <modül> <kurIslevi> <etiket> x,z,y,hx,hz,hy …"` (modül uzantısız: `diyadin-kanyon`). Telefon: `"MOBIL=1 node …"`, gece: `"GECE=1 node …"`, veri işlevini de uygulamak için `"VERI=<islev> node …"`.
  Bir koşuya 4 kamera koy, gereksiz koşma; "sıra bekliyor" yazarsa bekle, öldürme. GitHub herkese açık: **uydu resmi, video karesi, videodan kesilmiş doku hiçbir yere eklenmez.** Komut içinde uydu işi yok.
- Yer bilgisi yalnız KAYNAKLAR.md'den, videodan ve uydudan. Görünmeyen yüz sade geçilir, dosya başında "tahmin" diye yazılır. Gerçek işletme, kurum arması, kişi adı yok. Güvenlik alanı gibi görünen yere girme.
- Yeni ışık yok (gece `emissive` + `grup.userData.lambalar`). Bütçe, modül başına: masaüstü ≤ 8 çizim, ≤ 40 bin üçgen; telefon ≤ 6 çizim, ≤ 12 bin üçgen. Malzemeyi paylaş, geometriyi birleştir.
- `onBeforeCompile` kullanırsan `customProgramCacheKey` ver. Doku gerekiyorsa kodla üret (canvas) ya da depoda duran serbest lisanslı dokuyu kullan; yeni dosya indirme.

## Bakmak

- Videolar: VIDEO-NOTLARI.md'deki komutla tek kare çıkar (`ciktilar/ilce-video/diyadin/<senin adın>/` içine), gerekirse kırp. Kareyi gözle oku: biçim, renk, oran.
- Uydu: `y-kaplica.jpg`, `y-toklucak.jpg`, `y-gunbuldu.jpg`, `y-sera.jpg`, `genel.jpg` (aynı klasörde; üstünde dünya metresi yazar). Daha yakını: `node araclar/ilce-koy-el.mjs diyadin bak <köy kimliği> <x> <z>` → 200 × 200 m'lik kare, 5 piksel = 1 m; sol üst köşesi verdiğin x, z (köy kimliği yalnız klasör adıdır: `k…` bir tanesini `ciktilar/ilce-koy/diyadin/pay.json`'dan al). Kasabanın içi için `sh araclar/ilce-bak.sh diyadin <parça> 4 a=x0,z0,x1,z1`.
- Dünya: x doğu, z güney (kuzey −z), metre. Uyduda damlar kat başına 0,8 m doğuya kaymış görünür.

## Arazi

- Oyunda yükseklik: kasabada (−2700…2740, −3100…3140) 16 m'lik ağ, köy karolarında 20 m'lik ağ; bu ağdan ince ayrıntı veride tutulamaz. Yar, kaya duvarı, köprü ağzı gibi dik yüzleri modül kendi ağıyla çizer; arazi yalnız arkasını tutar.
- Araziyi değiştirmek: yalnız kendi `araclar/ilce/diyadin/duz-<ad>.mjs` dosyana `alanlar` yaz (biçimi `duz.mjs` başında), sonra `node araclar/diyadin-arazi.mjs` (saniye sürer, hep ham hâlden başlar). Yükseklik okumak: `node araclar/diyadin-arazi.mjs y x,z x,z …` (`HAM=1` ile düzeltmesiz).
  Evlerin ve yolların altını bozma: yolun eğimi araba için en çok %12–15 kalsın; ev bulunan düğümün yüksekliğini değiştirme (tek istisna: duz-kanyon.mjs, yarın üstünde kenara 50 m'den yakın düğümleri plato kotuna yükseltir; yükselti verisi yarı yaydığı için).
- Arazinin üstüne konan, üstünde yürünen ya da sürülen yüzey `zemin.yuzeyY` sarılarak verilir (yalnız araziden yüksek olabilir), engel `zemin.engelMi` ile (örnek: `taslicay-kiyi.js` sonu, `taslicay-dogu.js` sonu).
- Sular: nehir ve dere çizimi oyunda haritadan gelir (`ornek/veri/diyadin/sehir.json` `dereler`, `koyler.json` `dereler`/`sular`); aynı yere ikinci su çizeceksen `veri(sehir)` içinde eskisini kaldırabildiğinden emin ol, yoksa üstüne bindirme.

## Bitti ölçütü

1. `node --check` ve modülün Node'da yüklenmesi: `node --import ./araclar/ilce-uc.mjs -e "import('./ornek/<modül>.js').then(m => console.log(Object.keys(m)))"`.
2. Kısa bir tarayıcısız denetim betiği (`araclar/diyadin-<ad>-dene.mjs`): çizim/üçgen sayısı (masaüstü ve telefon), havada duran ya da gömülü parça, yola giren engel, yürünen yüzeyde delik.
3. Stüdyo görüntüsü videodaki/uydudaki görünüşle yan yana kıyaslandı, bariz fark düzeltildi. En az bir telefon ve bir gece görüntüsü.
4. Rapor kısa: ne yapıldı, dosyalar, dışa verilen işlev adları, sayılar, hangi görüntü iyi bir özet (yol ver), neler tahmin, neler eksik.
