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
