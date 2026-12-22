# Baran 3B karakter çalışması

`ciktilar/baran/Baran.html` internet bağlantısı olmadan tarayıcıda açılır. WebGL 2 gerektirir. Model ve görüntüleyici bu dosyanın içindedir. Soldaki düğmelerle açı seçilir. Sürükleyerek döndürülebilir, tekerlekle yakınlaştırılabilir.

`Baran.glb` 53 eklemli model ve sekiz saniyelik bekleme animasyonunu içerir. `Baran.png` dört kamerayı yan yana gösterir. `portre.png` ve `yuz.png` yakın çekimlerdir.

## Üretim

Depo kökünde Node 24 ile çalıştırılır. Betikler mevcut three.js modüllerini ve C:/agrioyun altındaki glTF Transform, sharp ve Playwright Core kurulumlarını okur. Üretim aynı adlı çıktıları yeniler.

```powershell
node araclar/baran/uret.mjs
node araclar/baran/bak.mjs Baran yuz portre on arka yan capraz goz dene
```

## Deri ceketli Baran

Kullanıcının ikinci görselindeki kısa saçlı, kolları bağlı pozu üretmek için iki komuta da `--deri` eklenir. Bu sürüm `ciktilar/baran-deri/` içine çıkar. `capraz.png` tam boy önizlemedir. `golge.mjs` temas gölgelerini bu pozda modelin köşe renklerine işler.

```powershell
node araclar/baran/uret.mjs --deri
node araclar/baran/bak.mjs --deri Baran yuz portre on arka yan capraz goz dene
```

Gövde, eklemler, yüz, saç, kıyafetler ve aksesuarlar kullanıcının görselleri örnek alınarak kodla oluşturuldu. Oyundaki karakter dosyaları kullanılmaz. Kullanılan three.js sürümünün MIT lisansı görüntüleyiciye gömülüdür.

Modelin dinlenme pozu ve eklem dönüşleri bu çalışmaya özgüdür. Oyunun hareket klipleri için yeniden hedefleme, düşük ayrıntı düzeyleri ve mobil ölçümler yapılmadı.

## Baran 03

Dik gövde, kısa saç ve simetrik A pozu için aşağıdaki komutlar kullanılır. Çıktılar `ciktilar/baran-03/` altındadır. Bu sürümde bağlama ve dinlenme pozu aynıdır. Yalnızca göz kırpma hareketi dosyaya gömülür. Kol ve gövde temas gölgesi işlenmez.

```powershell
node araclar/baran/uret.mjs --dik
node araclar/baran/bak.mjs --dik Baran yuz portre on arka yan capraz goz dene
node araclar/baran-donustur.mjs ciktilar/baran-03/Baran.glb ciktilar/baran-03/prova baran-03
```

Son komut yalnızca ayrı bir prova kopyasını oyunun iskeletine dönüştürür. Yüksek ayrıntılı dosya görsel inceleme içindir.
