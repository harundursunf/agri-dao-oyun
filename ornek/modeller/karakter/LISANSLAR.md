# Karakter modelleri: kaynaklar ve lisanslar

## MakeHuman / MPFB (CC0)

`makehuman-erkek.glb`: eski projede (`C:/agrioyun`, `blender/oyun-karakter.py`) GitHub Actions'ta Blender 5.2.5 ve
MPFB 2.0.18 ile üretilen `oyuncu-male1591.glb` (karakter #7, iş akışı 48651774044); dosya değiştirilmeden kopyalandı.

- Vekil ağ `male1591`, `game_engine` iskeleti (53 kemik); ten `young_caucasian_male`, saç `short04`, kaş `eyebrow001`,
  kirpik `eyelashes01`, göz `low-poly`, giysiler `male_casualsuit06` ve `shoes02`.
- MakeHuman sistem varlıkları ve MPFB verisi (temel ağ, iskelet, ağırlıklar): CC0 1.0.
  MakeHuman projesi: https://www.makehumancommunity.org/ · MPFB: https://extensions.blender.org/add-ons/mpfb/
- Giysi dokusundaki göğüs ve sırt logoları ile koldaki turuncu parça üretimde düz kumaşla örtüldü (`doku_temizle`).

## Quaternius Universal Animation Library (CC0)

Klipler, Quaternius Universal Animation Library (UAL1) kliplerinden MakeHuman iskeletine yeniden hedeflendi
(`blender/yeniden-hedef.py`): `bekle` ← Idle_Loop, `yuru` ← Walk_Loop, `kos` ← Jog_Fwd_Loop, `hizli_kos` ← Sprint_Loop.

- Lisans: CC0 1.0. Kaynak: https://quaternius.com/

## Apo (çay ocağı) — MakeHuman / MPFB (CC0)

`apo.glb`: `C:/agrioyun` deposunun `apo-karakter` dalında (`araclar/veri/karakterler.json` → `apo-gundelik`) GitHub Actions'ta
Blender 5.2.5 ve MPFB 2.0.18 ile üretildi (iş akışı 50141335309); dosya değiştirilmeden kopyalandı. Vekil ağ `male1591`, yaş 0,8
(≈64), ten `old_caucasian_male`, saç `short04`, giysi `male_casualsuit02` + `shoes02`. Oyunda giysi siyah kazak ve koyu pantolona
boyanır (göğüsteki MakeHuman logosu ve kol şeritleri görünmez); kasket, kır pala bıyık ve kır saç kodla eklenir (`ornek/apo-aksesuar.js`).
Lisans: CC0 1.0 (MakeHuman sistem varlıkları ve MPFB verisi); klipler Quaternius UAL1 (CC0).

## Ana Karakter (Tripo, ücretli plan)

`ana-erkek.glb` ve `ana-erkek-mobil.glb`: kullanıcının Tripo'da (tripo3d.ai) ücretli planla ürettiği model (2026-12-21;
kaynak dosya `ana-karakter.glb`, depoda değil: `ciktilar/karakter/tripo/`). Ücretli planda üretilen modelin ticari kullanım
hakkı kullanıcıdadır (Tripo'nun fiyat sayfası: ücretli planlar "Private Models · Commercial Use"). Dosyanın içinde Tripo'nun
yapay zekâ üretim etiketi (asset.extras.AIGC) çevrilen dosyalarda da duruyor.
`araclar/tripo-donustur.mjs` ile üretildi (Blender'sız): gövde Mixamo iskeletinden oyunun iskeletine bağlandı (kemik adları ve
dinlenme dönüşleri `makehuman-erkek.glb`'den, eklem yerleri modelden), boy 1,762 m'ye ölçeklendi, dokular 1024 WebP'ye indi.
Telefon sürümü meshoptimizer ile 23,8 bin üçgene seyreltildi (renk dokusu 1024, normal ve pürüzlülük 512).
Klipler `makehuman-erkek.glb`'den (Quaternius UAL1, CC0).
