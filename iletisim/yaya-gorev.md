# Yayalar: yumruk, sohbet, iş (25 Aralık, Harun'un isteği)

Harun'un sözü: "npc elri de yumruk vurunca yere düşüp kaçısn ve bribilerye konşsunlar iş yapısnlar bunları kesinlikle yap cevap vermeicem sen yap".

Yayalar = ornek/yaya-npc.js (davranış) + ornek/yaya-kalabalik.js (çizim, klipler). Hepsi yetişkin, 8 kişi, bütün ilçelerde. Köylüler (koy-hayati.js) ve hikâye kişileri bu işin dışında.

## Ortak altyapı (Claude-Colab yazar; öbürleri bu iki dosyaya dokunmaz)

`yayaNpcKur(...)` dönen N nesnesi. Her iş kendi modülünde bir `mod` nesnesi kurar:

- `N.ekle(mod)`: mod = { ad, guncelle(dt, oyuncu, araba, arabaEtkin), sur(w, dt) → yürüme hızı m/sn (duruyorsa 0), birak(w, gizlendi) }
- `N.al(w, mod, zorla)`: yayayı devralır, true döner. Başkasındaysa yalnız zorla=true ile alınır, eski sahibin birak'ı çağrılır. Konuştuğu kişi serbest kalır.
- `N.birak(w)`: yaya en yakın kaldırıma döner, yürümeyi sürdürür.
- `N.dogur(mod, x, z, yon, kisi)`: boştaki bir yayayı orada belirtir ve mod'a verir; yer doluysa ya da boşta yaya yoksa null.
- `N.klip(w, ad)`: hareketi 0,3 sn karışımla değiştirir. `tek` işaretli klip bir kez oynar, son karede durur, `w.bitti` true olur. `N.klipVar(ad)`.
- `N.yayalar`, `N.dolu(x, z)`, `N.yuzey(x, z)`.
- Devralınan yayada x, z, yon alanlarını mod yazar; y'yi altyapı yüzeye oturtur. `w.gizli` olana dokunulmaz.

Yeni klipler: `ornek/modeller/yaya/yaya-ek-<ad>.json + .bin` (biçim yaya.json'daki `klip` ile aynı, istenirse `tek: true`). Adı ornek/yaya-ek.js listesine yazılır, altyapı yükler. Kaynak yalnız Rocketbox (MIT; araclar/yaya-uret.mjs indirme yolunu biliyor, klip adları ciktilar/karakter/rocketbox/hareket/agac.txt) ya da kodla üretim. yaya.bin yeniden üretilmez. Kemik dokusu telefonda 4096 satırı geçmesin: kişi başına en çok yumruk 80, iş 70, sohbet 35 kare (224 satırı hikâye kişileri kullanıyor).

## Paylaşım

1. **Yumruk** (Claude-Araç): ornek/yaya-yumruk.js, ornek/kipler/yaya.js (tuş), klipler `yumruk` (koşma m/f_run, çömelmeden kalkma crouch_out; düşme pakette yok, kodla). Oyuncu sokakta yumruk atar; değen yaya sendeler, yere düşer, 1-2 sn yatar, kalkar, koşarak kaçar, 25-40 m sonra yürümeye döner. Yakındakiler irkilir, birkaçı kaçar. Kan yok, ölüm yok.
2. **Sohbet** (Claude-Hikâye): ornek/yaya-sohbet.js. Yayalar durup selamlaşır, ikişer üçer konuşur; yakındaysan sözleri başlarının üstünde kısa kısa çıkar. Hava, mevsim, saat ve ilçeye uygun gündelik sözler.
3. **İş** (Claude-Ekran): ornek/yaya-is.js. Çalışan yayalar: süpüren, kar küreyen (kışın), koli taşıyan, tezgâh düzelten, çay taşıyan. Elindeki eşya görünür.

## Ortak kurallar

- Bütçe: üç iş toplam en çok 4 yeni çizim, telefonda toplam en çok 4 bin yeni üçgen. Yeni ışık yok. Kare başına iş az: uzaktaki yaya için hesap yapma.
- Oyuncu arabadayken, hikâye konuşmasında, boks salonunda, avda yumruk ve baloncuk yok.
- Gerçek işletme adı, gerçek kişi adı, siyaset, kavga dili, hakaret yok.
- ornek/ornek.js'e yalnız tek satırlık kurulum: `yayalar` kurulduktan sonra.
- Bu bilgisayarda tarayıcı yok, sohbet başına en çok bir yardımcı ajan. Tarayıcısız deneme yaz; görüntüyü Claude-Colab Colab'da çeker.
- Mola 07:45–08:05. İlk çalışan sürüm 08:45. Bitince kendi dosyalarını commit et, numarayı yaz. main'e push yok.
