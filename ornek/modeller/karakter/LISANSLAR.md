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

## Apo (çay ocağı) — eski sürüm, MakeHuman / MPFB (CC0)

2026-12-21'den beri `apo.glb` Tripo modelidir (aşağıda "Ana Karakter" bölümü). Bu bölüm git geçmişindeki eski sürüm içindir.
Eski `apo.glb`: `C:/agrioyun` deposunun `apo-karakter` dalında (`araclar/veri/karakterler.json` → `apo-gundelik`) GitHub Actions'ta
Blender 5.2.5 ve MPFB 2.0.18 ile üretildi (iş akışı 50141335309); dosya değiştirilmeden kopyalandı. Vekil ağ `male1591`, yaş 0,8
(≈64), ten `old_caucasian_male`, saç `short04`, giysi `male_casualsuit02` + `shoes02`. Oyunda giysi siyah kazak ve koyu pantolona
boyanır (göğüsteki MakeHuman logosu ve kol şeritleri görünmez); kasket, kır pala bıyık ve kır saç kodla eklenir (`ornek/apo-aksesuar.js`).
Lisans: CC0 1.0 (MakeHuman sistem varlıkları ve MPFB verisi); klipler Quaternius UAL1 (CC0).

## Rocketbox 2 (deneme oyuncu seçeneği) — Microsoft Rocketbox (MIT)

`rocketbox2-erkek.glb`: Microsoft Rocketbox avatar kütüphanesinden `Assets/Avatars/Adults/Male_Adult_02`
(https://github.com/microsoft/Microsoft-Rocketbox). `araclar/rocketbox-donustur.mjs` ile üretildi (Blender'sız): gövde oyunun
şimdiki iskeletine bağlandı (kemik adları ve dinlenme dönüşleri `makehuman-erkek.glb`'den, eklem yerleri avatardan), boy 1,762 m'ye
ölçeklendi, yüz kemiklerinin ağırlıkları `head` kemiğine toplandı, dokular 1024 WebP'ye indirildi (specular dokular kullanılmadı).
Klipler `makehuman-erkek.glb`'den (Quaternius UAL1, CC0): dönüşler aynen, pelvis ötelemesi bacak boyu oranıyla.

- Lisans: MIT. Copyright (c) 2020 Microsoft.

  Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation
  files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy,
  modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software
  is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be
  included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
  EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
  NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER
  IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER
  DEALINGS IN THE SOFTWARE.

## Baran (CC0)

`doruk-erkek.glb` modeli, yukarıdaki MakeHuman/MPFB ve Quaternius kaynaklı
`makehuman-erkek.glb` temel alınarak üretildi. Mont, kapüşon, bere ve sakal
geometrisi bu proje için `araclar/doruk-uret.mjs` ile oluşturuldu.
İki sürümün yüz ve iris dokuları `araclar/doruk-yuz.mjs` ile üretildi.
Yüzün ek geometrisi MakeHuman baş ağından türetildi.
Yeniden üretmek için depo kökünde `node araclar/doruk-uret.mjs` çalıştırılır.

`dorukyaz-erkek.glb` aynı CC0 kaynaklarını kullanır. Yazlık sürümde
male_casualsuit06 tişörtü renklendirildi. Üretim komutu `node araclar/doruk-uret.mjs --yaz`.

## Ana Karakter (Tripo, ücretli plan)

`ana-erkek.glb` ve `ana-erkek-mobil.glb`: kullanıcının Tripo'da (tripo3d.ai) ücretli planla ürettiği model (2026-12-21;
kaynak dosya `ana-karakter.glb`, depoda değil: `ciktilar/karakter/tripo/`). Ücretli planda üretilen modelin ticari kullanım
hakkı kullanıcıdadır (Tripo'nun fiyat sayfası: ücretli planlar "Private Models · Commercial Use"). Dosyanın içinde Tripo'nun
yapay zekâ üretim etiketi (asset.extras.AIGC) çevrilen dosyalarda da duruyor.
`araclar/tripo-donustur.mjs` ile üretildi (Blender'sız): gövde Mixamo iskeletinden oyunun iskeletine bağlandı (kemik adları ve
dinlenme dönüşleri `makehuman-erkek.glb`'den, eklem yerleri modelden), boy 1,762 m'ye ölçeklendi, dokular 1024 WebP'ye indi.
Telefon sürümü meshoptimizer ile 23,8 bin üçgene seyreltildi (renk dokusu 1024, normal ve pürüzlülük 512).
Klipler `makehuman-erkek.glb`'den (Quaternius UAL1, CC0).

Aynı yolla ve aynı lisansla (kullanıcının Tripo ücretli planı, 2026-12-21; kaynaklar `ciktilar/karakter/tripo/`):
- `anayaz-erkek.glb` / `-mobil.glb`: aynı adamın yazlığı (siyah tişört, beyaz spor ayakkabı), kaynak `ana karakter yaz.glb`;
  'ana' seçiliyken yazın kendiliğinden giyilir. 49 bin üçgen, telefonda 24,5 bin.
- `apo.glb` / `apo-mobil.glb`: çay ocağındaki Apo (kasket, kır bıyık, siyah kazak modelin kendisinde), kaynak `Apo.glb`;
  boy 1,724 m (eski Apo'nunki, `BOY=1.724`). 48,4 bin üçgen, telefonda 24,2 bin.
  Ağzı 2026-12-22'de `araclar/agiz-ekle.mjs` ile açılır yapıldı (dudak çizgisi kesildi, çene kemiği, diş ve ağız içi kodla).
- `berfin.glb` / `-mobil.glb`: "B Yüzü" hikâyesindeki Berfin (2026-12-25; koyun yakalı mont, topuz saç), kaynak `berfin.glb`; boy 1,762 m
  (topuzla). 58,1 bin üçgen, telefonda 29,7 bin. Ağzı ve yüz şekilleri aynı yolla eklendi. Kişi kurgudur, gerçek birine benzetilmedi.

## Yaya hareketleri: Microsoft Rocketbox (MIT)

`hareket.json` + `hareket.bin`: bütün GLB oyuncu karakterlerinin yürüme, koşu ve durma hareketleri (2026-12-22). Kaynak:
https://github.com/microsoft/Microsoft-Rocketbox `Assets/Animations`: `m_walk_slow_02`, `m_walk_fast_01`, `m_walk_fast_02`,
`m_run_slow_01`, `m_run_neutral`, `m_run_fast_01`, `m_idle_neutral_01`, `m_idle_neutral_06`, `m_idle_neutral_09`;
kalkış, duruş ve dönüş: `m_walk_start`, `m_walk_stop`, `m_run_start`, `m_run_stop`, `m_turn_left_60_to_walk`,
`m_turn_right_120_to_walk`, `m_turn_left_180_to_walk` (sağ-sol aynalı kopyalarıyla).
`araclar/hareket-donustur.mjs` ile oyunun iskeletine aktarıldı (yalnız kemik dönüşleri ve kalça yolu; ağ ya da doku yok).
Karakter GLB'lerinin içindeki Quaternius klipleri durur: sürücü, motor, oturma ve zıplama onları kullanır.

`hareket-otur.json` + `hareket-otur.bin`: oturan Apo'nun konuşma, dinleme ve bekleme hareketleri (omurga, baş, kollar, parmaklar;
2026-12-22, aynı kaynak ve aynı betik): `m_gestic_talk_neutral_01/02`, `m_gestic_talk_relaxed_01/02`, `m_gestic_listen_accept_01/04`,
`m_sit_chair_idle_relaxed_01`, `m_sit_chair_idle_neutral_01`, `m_sit_chair_idle_look_around`, `m_sit_chair_idle_touch_face`,
`m_sit_chair_idle_dust`, `m_sit_chair_gestic_thoughtful`.

- Lisans: MIT. Copyright (c) 2020 Microsoft. Tam metin yukarıda, "Rocketbox 2" bölümünde.

## Şehir yayaları: Microsoft Rocketbox (MIT)

`../yaya/yaya.json`, `yaya.bin`, `yaya.webp` ve `512/yaya.webp` (2026-12-22): sokaktaki kalabalık (yaya-kalabalik.js).
https://github.com/microsoft/Microsoft-Rocketbox `Assets/Avatars/Adults`: `Male_Adult_02`, `Male_Adult_03`, `Male_Adult_05`,
`Male_Adult_07`, `Male_Adult_14`, `Male_Adult_20`, `Female_Adult_06`, `Female_Adult_09`; `Assets/Animations`:
`m_walk_neutral_01`, `m_walk_stroll_01`, `f_walk_neutral_01`, `f_walk_slow_01`, `m_idle_neutral_06`, `f_idle_neutral_02`,
`m_gestic_talk_neutral_01`, `f_gestic_talk_neutral_01`, `m_gestic_listen_relaxed_01`, `f_gestic_listen_neutral_02`,
`m_cell_phone_textmessage`, `f_cell_phone_textmessage`.
`araclar/yaya-uret.mjs` ile üretildi: kemik 80'den 22'ye, üçgen kişi başına 7 binden 2.200 ve 620'ye indirildi, dokular tek
resimde toplandı; giysi renkleri oyunda değişir, eldeki telefon kodla eklendi.
`../yaya/yaya-ek-is.json/.bin` (2026-12-25): süpürme, kar küreme, koli, tepsi ve tezgâh duruşları `araclar/yaya-is-uret.mjs` ile kodla yapıldı
(aynı paketin yürüme ve bekleme duruşu üstüne); eldeki eşyaları `ornek/yaya-is.js` kodla çizer, dış varlık yok.
`../yaya/yaya-ek-yumruk.json/.bin` (2026-12-25): koşma `m_run_neutral`, `f_run_neutral` (aynı paket, `Assets/Animations`); düşme, yerde yatma, kalkma ve
irkilme pakette olmadığı için `araclar/yaya-yumruk-klip.mjs` ile kodla yapıldı.

- Lisans: MIT. Copyright (c) 2020 Microsoft. Tam metin yukarıda, "Rocketbox 2" bölümünde.
