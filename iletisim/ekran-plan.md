# Ekran gece işi: 7 ajanın ortak planı (2026-12-25)

Önce oku: iletisim/gece-kurallari.md, AGENTS.md, .claude/skills/rota-agri/SKILL.md (dosya tablosu ve tuzaklar). Büyük dosyayı baştan sona okuma; ara, aralığı oku.

## Kesin kurallar

- **Yalnız kendi dosyalarına yaz** (aşağıdaki tablo). index.html, ornek.js ve başkasının dosyasına yazma; oraya gereken satırı raporundaki "BAĞLA" bölümüne aynen yaz (dosya, hangi satırın yanına, kod). Bağlamayı ana sohbet yapar.
- git komutu yalnız okuma: status, diff, log, show. checkout, restore, stash, reset, clean, add, commit, push yok.
- **Bu bilgisayarda oyun, tarayıcı, sunucu açma.** Yalnız tarayıcısız `node` betiği, saniyeler süren. Boş bellek ~0,8 GB. node ya da python'dan önce kilit al: `until mkdir /c/agridaoyun/ciktilar/ekran-kilit 2>/dev/null; do sleep 3; done; <komut>; rmdir /c/agridaoyun/ciktilar/ekran-kilit`. Kilidi 1 dakikadan uzun tutma, komut hata verse de bırak.
- Alt ajan başlatma. AskUserQuestion yok; kararı ver, rapora yaz.
- three.js r187, derleme yok, yeni paket yok, yeni ışık yok. Yorumlar Türkçe. Satır sonunu değiştirme (bazı dosyalar CRLF), biçimlendirici koşma.
- giris.js'teki commit'siz Patnos satırına ve index.html'deki boks düğmelerine dokunma.

## Renk ve yazı

Harun sabah üç temadan birini seçecek. Bu yüzden yeni kodda renk ve yazı tipi doğrudan yazılmaz:
- CSS: index.html `:root` değişkenleri: --bg --bg2 --panel --cam --fg --mut --alt --altYazi --altSoluk --bd --cizgi --iyi --kotu --rota --rotaKenar --isRota --hedef --kose --dokun(44px) --yazi --yaziDar --golge. Eksik değişken gerekiyorsa BAĞLA'ya adıyla ve varsayılanıyla yaz.
- Tuval: `import { temaRenk, temaYazi } from './tema-renk.js'` → temaRenk('--rota'), temaYazi(12, 700). Haritanın zemin/yol paleti harita-tema.js TEMALAR'da kalır (gündüz/gece).
- Direksiyonun ve pedalların görünüşü değişmez (yeri ve boyutu değişebilir).
- Üslup bugün "Sinema": kutusuz, gölgeli yazı, az kutu, amber vurgu. Emoji simge yerine çizgi/dolgu simge (telefonda emoji her cihazda başka görünür).

## Dosyalar

| # | İş | Yazdığı dosyalar |
|---|---|---|
| 1 | Büyük harita (H) | harita.js, yeni harita-simge.js (yer simgeleri, tuval yolu; küçük harita da kullanır), yeni harita-yazi.js (yazı yerleştirme, saf, node'da denenir), ekran-harita.css |
| 2 | Küçük harita, yol gösterme, ilçeler arası yol, yola dönme | harita-tema.js, navigasyon.js, yeni harita-il.js, yeni yola-don.js |
| 3 | Sürüş ekranı, görev kartı | yeni surus-ekran.js, ekran-surus.css |
| 4 | Telefon yerleşimi, dokunma | dokunmatik.js, mobil.css |
| 5 | İlk açılış, ipuçları, menü | oyun-ui.js, giris.js, yeni ipucu.js, ekran-menu.css |
| 6 | Telefon hızı, bellek | yeni ekran-olc.js (gerekirse), yeni baglam-koru.js, araclar/ekran-yuk.mjs; başkasının dosyasındaki sorunu rapora yazar |
| 7 | Oynayarak denetim | araclar/ekran-dene.mjs, iletisim/ekran-bulgular.md |

## Birbirine bağlanan yerler (sabit)

- **harita-simge.js** (1): `simgeCiz(g, tur, x, y, { boy = 22, renk, soluk = false, secili = false })`. Türler: durak, gorev, benzin, galeri, taksi, minibus, is, av, avbayi, koy, mezra, eczane, otel, cami, okul, lokanta, kafe, otogar, ptt, belediye, adliye, hastane, otopark, kamp, seyir, gezi, kale, turbe, market, park, tarla, at, araba, arazi, kapi, hedef, zirve. Bilinmeyen tür → nokta. Harf/emoji kullanmaz.
- **harita-yazi.js** (1): `yaziYerlestir(adaylar, engeller, W, H)`; öncelik sırası, birden çok yön denemesi (sağ, sol, üst, alt), sığmayan gizlenir. İki yazı asla üst üste binmez; deneme betiği araclar/harita-yazi-dene.mjs bunu sayıyla kanıtlar.
- **harita-il.js** (2): saf `ilYolu(baslangic, bitis)` → ilçe kimlikleri dizisi (ILCELER kapilar grafiği), `sonrakiKapi(hedefIlce)` → bulunulan ilçedeki kapı durağı; `ilHaritasiKur(kap, { ctx, sec })` → { ciz(), kapat() }: sekiz ilçe, aralarındaki yollar, bulunulan ilçe, seçilen ilçeye geçilecek yol ("Doğubayazıt → Diyadin → Taşlıçay") ve "Yola çık" düğmesi. Son hedef ilçe sessionStorage'da durur; yeni ilçe yüklenince yol tarifi bir sonraki kapıya kendiliğinden kurulur, son ilçeye varınca biter. Büyük haritada "İlçe / Ağrı ili" anahtarıyla 1 numaralı ajan yerleştirir.
- **ctx.nav** (2): bugünkü API korunur (hedefAyarla, iptal, aktif, durum, miniCiz, haritaCiz, rotaNoktalari; arac-ekran.js, tendurek-gorev.js, agridagi-gorev.js, cay-ocagi.js kullanıyor). durum() içine `donus`, `kalan`, `sapti` (rotadan çıktı mı), `yon` (araca göre açı, rad) olsun. `kartGizle(true)` ile kendi kartını kapatır (kart surus-ekran.js'e geçer).
- **surus-ekran.js** (3): `surusEkranKur(ctx, { isler, gorevler: () => …, oyunUi, sehirHedef })` → { guncelle(dt, k), hedefBilgi() }. Tek hedef kartı; öncelik: hikâye görevi (ctx.hikaye?.durum?.(), try/catch, 0,25 sn'de bir) → etkin iş/meslek → oyuncunun yol tarifi → boş (kart küçülür). Kartta: görev adı + 2/5, adım yazısı, yön oku, uzaklık, dönüş. Bugünkü #ust, #navKart, #rotaBilgi üç ayrı kutu yerine bu tek kart. hikâye hedefi varsa yol çizgisini ctx.nav ile kurar; oyuncunun seçtiği hedefi ezmez.
- **yola-don.js** (2): `yolaDonKur(ctx, { isinlan, bildir })` → { guncelle(dt, k), don(), onerilir() }. Araç 4 sn gazda kımıldamıyorsa, devrildiyse ya da en yakın yoldan uzaksa önerir; don(): en yakın yola, yol yönünde, duran araçla koyar. Para/süre cezası yok. Surus fiziği değişmez.
- **ipucu.js** (5): `ipucuKur(ctx, { bildir })` → { guncelle(dt, k), goster(id), sifirla() }. Bir anda tek ipucu, kısa cümle, telefonda dokunma sözüyle, klavyede tuş adıyla; yapılınca kaybolur, bir kez gösterilir (localStorage).
- **Telefon**: 667×375, 844×390, 915×412, 932×430 yatay. Sol alt direksiyon, sağ alt pedal: parmak bu alanları kapatır, oraya bilgi konmaz. Orta alt ve üst şerit bilgi için. Dokunma hedefi en az 44 px, aralık en az 8 px. Çentik için env(safe-area-inset-*).

## Hız

Ekran işi telefonda kare başına 0,5 ms'yi geçmesin. DOM'a yalnız değer değişince yaz; her karede innerHTML, title, style yok. Büyük kare başına nesne üretme. Tuval boyutunu yalnız değişince ata.

## Rapor (son mesajın, en çok 40 satır)

1. Ne yaptın, dosyalar. 2. Hangi tarayıcısız betikle ne doğrulandı (sayı). 3. BAĞLA: başka dosyaya girecek satırlar. 4. Denenmeyen. 5. Başkasının dosyasında gördüğün hata (dosya:satır). 6. Harun'a sorulacak (varsa).

## Dikkat (Harun)

Harun: "çok dikkatli ol, bozma farklı yerleri": yalnız kendi dosyan, var olan davranış kaybolmasın.

Molaları Harun 2026-12-25 sabahı kaldırdı.
