# Berfin: "B Yüzü" (25 Aralık 2026)

Harun'un isteği: "Berfin'i arabaya, sağıma alayım; uygun bir yerde hikâyeli bir alan olsun; yanına varınca hikâye başlasın, arabada müzik çalsın. Başka yeri bozmadan." Hikâye metni yoktu, bu dosya özüdür. Yalnız Doğubayazıt ilçesinde kurulur.

## Hikâyenin özü

- Berfin (24, koyun yakalı mont, topuz saç) İstanbul'dan gece otobüsüyle gelmiş. Kasabadan İshak Paşa Sarayı'na çıkan yolun kenarında, ayağının dibinde küçük bir valiz, elinde pilli eski bir teyple bekliyor.
- Babası (Cafer, bu yolda yıllarca minibüs sürmüş; geçen kış ölmüş) ardında bir kaset bırakmış. Üstünde kendi yazısı: "Saray yolu. Berfin'le dinlenecek." Berfin her yaz "bu sefer gelirim" demiş, gelememiş. Kaseti tek başına, yerinde dinleyememiş: "yolda" dinlenmesi gerek.
- Teyp Berfin'in; kucağında tutar. Bu yüzden araba hangisi olursa olsun hikâye çalışır.
- A yüzü: babanın sevdiği ezgi (sözsüz). Yol boyunca Berfin babasını anlatır; güldürür de. Müzik "çıt" diye biter.
- Kaseti çevirirler. B yüzü: babanın sesi (yazıyla). Berfin'e konuşmuş; şakacı, sakin, kısa. Ezgi arkada, daha yalın.
- Baba son isteğini söyler: yukarı varınca arabadan insin, ovaya dönsün, sırtını saraya versin.
- Varış: saray meydanı. İnerler. Berfin ovaya bakar. Kasetin en sonunda, unutulmuş bir kayıt: altı yaşındaki Berfin'in kahkahası ve bir cümlesi. Son söz, sade. Kaseti oyuncuya bırakır: "Bende ezberi var. Sen bu yoldan geçtikçe çal."
- Ödül: kaset artık oyuncunun. Arabadayken istediği zaman çalıp kapatabilir (kalıcı, kayıtlı).

Üslup: kısa cümle, konuşma dili, gerçek insan ağzı. Ağlatmaya çalışma, reklam ağzı yok, öğüt yok. Her ciddi andan önce ya da sonra küçük bir gülümseme. Romantik ilişki yok: iki yabancı, bir yol. Kişi ve olay kurgu; yer bilgisi yalnız kanıtlı olan (berf Kurmancîde "kar" demek; saraydan ova ve kasaba görünür). Tarih, ölçü, gerçek işletme adı yazma. Yazıyla konuşur, ses kaydı üretilmez.

## Evreler (berfin.js)

`bekliyor` → `karsilama` (konuşma kipi) → `biniyor` (kapıya yürür, oturur) → `yol` (A yüzü → çevirme → B yüzü) → `vardi` (iner, seyir yerine yürür) → `son` (konuşma kipi) → `bitti`.
Başlama: arabayla yanına yaklaşıp durunca (≤ 9 m, hız < 1 m/sn) ya da yaya yanına varınca (≤ 3 m) kendiliğinden. Başka görev, iş ya da konuşma sürüyorsa başlamaz; Berfin orada bekler. Yaya gelindiyse Berfin "arabanı getir" der, arabayla gelinince sürer.
Yolda: arabadan inilirse Berfin bekler; yoldan çok sapılırsa söylenir ama kızmaz; 1 km'den çok uzaklaşıp 60 sn geçerse ya da ışınlanılırsa hikâye incelikle durur, Berfin yerine döner, sonra yeniden başlanabilir.

## Dosyalar ve sözleşme (hepsi ornek/ içinde, yeni dosya; herkes yalnız KENDİ dosyasına yazar)

```js
// berfin-yer.js  (three ve DOM yok; saf veri + hesap)
export const BEKLEME = { x, z, yon, dur: { x, z, yon } };   // Berfin'in durduğu yer (yol dışı) ve arabanın duracağı sağ şerit noktası
export const DURAK_ALANI = { x, z, yon, en, boy };          // eşyaların (bank, valiz, tabela) kurulacağı boş, düz alan
export const VARIS = { x, z, yon, r };                      // arabanın duracağı yer: saray meydanının dışındaki park
export const SEYIR = { berfin: { x, z, yon }, oyuncu: { x, z, yon }, kamera: { x, z, y, bak: { x, y, z } } }; // ovaya bakan nokta
export const YOL_BOY = 0;                                   // BEKLEME.dur → VARIS yol uzunluğu (m)
export function ilerlemeKur(yolAgi) → { oran(x, z), kalan(x, z), uzak(x, z) } // oran 0–1 (yalnız artar), uzak: güzergâha dik uzaklık (m); her karede çağrılabilecek kadar ucuz

// berfin-metin.js  (saf veri; konusma.js'in KISILER/CUMLELER/AKIS biçimi + yol satırları)
export const KISILER; export const KARSILAMA = { CUMLELER, AKIS }; export const ARABASIZ = { CUMLELER, AKIS }; export const SON = { CUMLELER, AKIS };
export const YOL = [ { an: 0.03, yuz: 'a', satirlar: [ { kim: 'berfin'|'sen'|'baba'|'cocuk', yazi, duygu?: 'mutlu'|'uzgun'|'saskin', eylem?: 'teyp'|'cal-a'|'cevir'|'cal-b'|'cal-son'|'dur' } ], secenek?: [ { yazi, cevap: [satırlar] } ] } ]; // an: yolun oranı, artan sırada
export const LAF = { uygunsuz: { motor, traktor, kamyon, dolu… }, yavas, hizli, carpma, saptin, indin, bekliyor, bozuldu }; // her biri kısa cümle dizisi
export const EKRAN = { ad, bolum, hedefler… };              // ekranda görünen bütün yazılar

// berfin-ses.js
export function kasetKur(ctx, { mobil }) → { yukle(): Promise, cal(parca: 'a'|'b'|'son', { bastan = true, dongu } = {}), dur(sn = 1.2), kis(oran 0–1), efekt('tus'|'cevir'|'bitti'|'kapi'), guncelle(dt, { kabin, uzak }), calan, sn, sure }
// dosyalar: ornek/ses/berfin/a.mp3, b.mp3, son.mp3 (besteyi araclar/berfin-muzik.py üretir)

// berfin-govde.js   (dışarıda ayakta duran, yürüyen Berfin; model: modeller/karakter/berfin.glb)
export function govdeKur(ctx, { mobil }) → { grup, hazirla(): Promise, goster(a), yerles(x, z, yon), yuru(noktalar, hiz): Promise, dur(), bak(x, y, z | null), salla(a), konus(seviye 0–1, duygu), guncelle(dt, oyuncu), bas(v3), konum }

// berfin-koltuk.js  (sağ ön koltukta oturan Berfin; ctx.d.araba.model'e takılır)
export function koltukKur(ctx, { mobil }) → { uygun(): { ok, neden }, kapi(): { x, z, yon }, hazirla(): Promise, otur(), kalk(), konus(seviye, duygu), bak('yol'|'sofor'|'cam'), teyp(goster), guncelle(dt), oturuyor }

// berfin-esya.js
export function esyaKur(ctx, { mobil }) → { grup, guncelle(dt, oyuncu, evre) }   // bekleme yeri
export function teypModeli({ mobil }) → { grup, makara(dt), kapak(a) }            // Berfin'in kucağındaki pilli teyp ve kaset (koltuk.js kullanır)

// berfin-ekran.js   (kendi <style>'ını ekler; başka css'e dokunmaz)
export function ekranKur(ctx, { mobil }) → { bolum(ust, ad, sn), soyle({ ad, renk, yazi, sn }): Promise, sec(yazilar, sn): Promise<index>, kaset({ yuz, ad, sn, sure } | null), ipucu(yazi | null), kapat(), guncelle(dt), gorunen }

// berfin.js  (akış; ötekileri dinamik import eder)
export function berfinKur(ctx, { mobil, bildir }) → ctx.berfin = { guncelle(dt), durum(), rota(), mesgul(), birak(), get evre() }; window.__berfin (deneme)
```

`ornek.js` bağlantısını ana sohbet yapar (yanındaki otobüs seferi gibi: try/catch, guncelle, etkinRota).
