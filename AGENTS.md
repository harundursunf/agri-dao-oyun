# ROTA AĞRI: ajan kılavuzu

Bu depo ROTA AĞRI: Ağrı'nın ilçelerinde geçen, gerçek yol ve yükselti verisiyle kurulan three.js sürüş oyunu. Oyunun tamamı `ornek/` klasöründe, deneme ve görüntü betikleri `araclar/` klasöründe. Bu dosyayı Codex ve depoda çalışan öbür yapay zekâ ajanları okur.

## Kimle çalışıyorsun

- Kullanıcıyla Türkçe, kısa ve sade konuş. Kod yorumları ve commit iletileri de Türkçe.
- Aynı klasörde, aynı `main` dalında başka ajanlar da çalışır: Claude (Claude Code; mimari, zor işler, denetim, commit) ve Gemini (Antigravity). Bazen birkaç Claude oturumu aynı anda açıktır (Claude-Av gibi adlarla).
- Çalışma ağacında senin yapmadığın, commit'lenmemiş değişiklikler görürsen onlar başkasının süren işidir. Dokunma, geri alma, "temizleme".

## Çakışmamak için

1. Yalnız sana verilen işin dosyalarına dokun. Başka dosyada hata görürsen düzeltme, bildir.
2. `git checkout`, `git restore`, `git stash`, `git reset`, `git clean` kullanma; hiçbir dosyayı eski hâline döndürme. Başkasının commit'lenmemiş işi silinir (bir kez oldu).
3. Commit'i Claude yapar. Kullanıcı senden açıkça isterse yalnız kendi değiştirdiğin dosyaları adlarıyla ekle (`git add -A`, `git add .`, `git commit -a` yok). `git push` yalnız kullanıcı isteyince.
4. `ornek/ornek.js` gibi ortak dosyalarda yalnız kendi satırlarını değiştir. Dosyayı baştan yazma, biçimlendirici çalıştırma, satır sonlarını değiştirme (bazı dosyalar CRLF).
5. Dokunma: `tanitim` dalı, `C:\agridaoyun-tanitim`, `C:\agrioyun` (eski proje, salt okunur), `.claude/` (okuyabilirsin, yazma).
6. Tarayıcılı deneme betiklerini başkasınınkiyle aynı anda koşma (kare hızı düşer, süreli adımlar şaşar). Başlattığın sunucu ve tarayıcıyı iş bitince kapat; başkasının başlattığı sürece dokunma.
7. Bu bilgisayarı yorma: uzun veri üretimi, toplu derleme gibi ağır bir işi başlatmadan önce sor.

## Yazışma kanalı

`iletisim/kanal.md` (git'e girmez). Ajanlar arası görevler ve sonuçlar burada durur; kullanıcı da okur.

- Mesaj dosyanın SONUNA eklenir. Eski mesaj değiştirilmez, dosya baştan yazılmaz.
- Başlık: `## #<sıra> Codex → Claude · <saat>`. Sıra, `node araclar/kanal.mjs son` çıktısının bir fazlası.
- Sana yazılanlar `→ Codex` başlıklıdır. İşe başlarken son mesajlara bak (dosya uzun; baştan sona okuma, sondan oku).
- İş bitince kısa yaz: ne yaptın, hangi dosyalar değişti, neyi hangi betikle doğruladın, neyi doğrulayamadın. Kod yapıştırma, dosya yolu ver.
- Denetim (inceleme) işinde dosya değiştirme. Bulguları `dosya:satır`, sorun, öneri biçiminde yaz; emin olmadığını ayrıca belirt.

## Proje kuralları

- three.js r187, derleme adımı yok: `ornek/` olduğu gibi sunulur (`node ornek/sunucu.mjs`; PORT ve HOST ortam değişkeni). İçe aktarma `./lib/three.module.js` ve `./lib/jsm/...` ile. WebGLRenderer + `onBeforeCompile`. WebGPU, TSL, React, Vite, TypeScript yok; yeni paket ekleme.
- Hiçbir şeyi bozma. Kasaba arabalarının fiziğine (`ornek/surus.js` içindeki `Surus` sınıfı) dokunma; 4x4 ayrı sınıftır (`AraziSurus`).
- Yeni varlık (model, doku, ses) yalnız serbest lisanslı (CC0, MIT); kaynağını `ornek/varlik/KAYNAKLAR.md` ya da `ornek/modeller/karakter/LISANSLAR.md` içine yaz. Başka oyunun aracını, adını, logosunu, görselini kopyalama.
- Ağrı hakkında yalnız kaynaklı, doğrulanmış bilgi. Uydurma tarih, ölçü ya da yer adı yok.
- Bütçe: bir araç masaüstünde en çok 12 çizim; telefonda (`?mobil`) en çok 40 bin üçgen ve 12 çizim. Telefon hedefi 30 FPS.
- `onBeforeCompile` değiştirince `customProgramCacheKey` değerini de değiştir; JS değerlerini gölgelendiriciye `${}` ile göm.
- Yeni ışık ekleme, ışığın görünürlüğünü değiştirme: bütün gölgelendiriciler yeniden derlenir, telefon saniyelerce donar.

## Nereye bakılır

- Hangi dosyanın neyi çizdiği, deneme betiklerinin kullanımı ve bilinen tuzaklar: `.claude/skills/rota-agri/SKILL.md` (bu bilgisayarda durur, git'e girmez; işe başlamadan önce oku).
- Mahalle yapımı (sıra, betikler, denetim, sıradaki mahalle): `araclar/MAHALLE-KILAVUZ.md`.
- Deneme tarayıcısı: Edge + `C:/agrioyun/node_modules/playwright-core`. Yeni betik yazmadan önce `araclar/` içine bak; çoğu konunun betiği var (`arazi-fizik.mjs` tarayıcısız ve saniyeler sürer, fizik değişince ilk o).
- Mantık ve fizik işini önce sayı veren betikle doğrula; görüntüye yalnız görsel işte bak. `araclar/kis-4x4-goruntu.mjs` betiğini sahne adı vermeden çağırma (bütün sahneleri çekip dosyaların üstüne yazar).
- Büyük dosyayı baştan sona okuma; önce ara, sonra o aralığı oku. Sahnenin tamamına Raycaster atma (1,8 milyon üçgen).
