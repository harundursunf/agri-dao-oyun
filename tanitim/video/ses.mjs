// Tanıtım videosu anlatımı: Gemini TTS ile tek istekte okunur, sessizliklerden cümlelere bölünür.
// Anahtar: C:\KürtçeReels\.gemini-key (ya da --anahtar .gemini-key-3); ekrana yazılmaz. Ücretsiz katman günde ~10 istek.
// Kullanım: node tanitim/video/ses.mjs [--ses Orus] [--anahtar .gemini-key] [--yalniz-bol] [--kesim 1.44,4.74,…]
// Çıktı: tanitim/video/ses/anlatim-ham.wav, cumle-<n>.wav, sureler.json
import fs from 'node:fs';
import path from 'node:path';

const arg = (ad, v) => { const i = process.argv.indexOf(ad); return i < 0 ? v : process.argv[i + 1]; };
// --liste starbucks: 2. Reels (Rota: Starbucks Doğubayazıt) anlatımı → tanitim/video/ses-starbucks/
const LISTE = arg('--liste', 'ilk');
const DIR = path.join(import.meta.dirname, LISTE === 'ilk' ? 'ses' : `ses-${LISTE}`), REELS = 'C:/KürtçeReels';
fs.mkdirSync(DIR, { recursive: true });
const AYAR = JSON.parse(fs.readFileSync(path.join(REELS, 'araclar', 'ses-ayar.json'), 'utf8'));
const SES = arg('--ses', 'Orus');
// "…" ve ":" tonlamayı bozuyordu (yapay duruyordu): yalın noktalama
const ILK = [ // 46 sn senaryo, reklam dili (2026-12-16: "gece olur her şey değişir" çıkarıldı)
  "Ağrı'da oyun mu olur demiştiniz?",
  'Olur!',
  'Hem de gerçek haritasıyla.',
  "Doğubayazıt'ın her sokağı, her caddesi oyunda.",
  'Lüks arabanı al, şehirde gaza bas.',
  'Tırların arasından Gürbulak yoluna çık.',
  "Yağmurda, çamurda, 4x4'le köy yollarına dal.",
  'Arabana bin, kendi köyüne, hatta kendi evine git.',
  'Köy minibüsünü doldur, yolcuları taşı.',
  "Ağrı Dağı'nın eteğinde dozerle toprak it.",
  "Gün doğarken balona bin, Ağrı'yı tepeden izle.",
  'Ve bu, daha sadece başlangıç.',
  'Sıra sende. Senin ilçen hangisi? Oyuna ne ekleyelim? Yorumlara yaz.',
  'Rota Ağrı. Çok yakında.',
];
// 2. Reels (2026-12-17, kullanıcı senaryoyu onayladı): Apo'nun öğüt bölümünde anlatım yok
const STARBUCKS = [
  "Doğubayazıt'ta Starbucks'a gittik!",
  'Ama önce yeniliklere bakın. Motosikletler geldi!',
  'Arabanın içine geç, şehri sürücü koltuğundan gör.',
  'İshak Paşa Sarayı baştan yapıldı.',
  'Artık içine de girebiliyorsun.',
  'Zindanına inmeye ne dersin?',
  "Sonra Iğdır yoluna, Apo'nun çay ocağına.",
  'Rota Ağrı. Çok yakında.',
];
// 3. Reels (2026-12-18, kullanıcı kare kare senaryoyu onayladı): Apo'nun öğüt bölümünde anlatım yok
const REELS3 = [
  'Bu oyunda sadece araba sürmüyorsun.',
  "Ağrı'dan başladık.",
  'Doğubayazıt, Ağrı merkez, Patnos ve daha niceleri.',
  'Mahalle mahalle, köy köy, ev ev oyuna koyduk.',
  'İster arabanı al, köyüne git.',
  "İster Apo'dan nasihat dinle.",
  "İstersen son model arabanla AVM'nin önünde piyasa yap.",
  'Biraz aksiyon mu istiyorsun? Ava çık!',
  'Avını sat, para kazan.',
  'Çünkü bu arabaları sürmek lazım!',
  'Rota Ağrı. Çok yakında.',
];
// 4. Reels (2026-12-21, kullanıcı kare kare senaryoyu onayladı: ciktilar/reels-mevsim/senaryo.jpg): kış çamuru → yaz → sonbahar traktör.
// "4L" Türkçede "dört el" diye söylenir: TTS "dört le" demesin diye okunuşuyla yazıldı (ekranda 4L).
const REELS4 = [
  "Ağrı'nın kışında köye çıkabilir misin?",
  'Bir de oyunda dene!',
  'Kar, çamur, buz. Yol senden güçlü.',
  "Saplandın mı? Dört el'e al, yüklen!",
  'Çamur camı kapattı mı? Sil, devam et.',
  'Mevsim değişir, yol değişir.',
  'Çamların arasından,',
  'köy yollarından,',
  'çimenlerin üstünden dağa!',
  'Sonbahar gelince,',
  'çamur bu kez traktörü sınıyor.',
  'Çıkacak mı?',
  'Rota Ağrı. Çok yakında.',
];
// 5. Reels (2026-12-22, kullanıcı senaryoyu onayladı): "Ağrı'da oyun yaptık!" → Apo cama vurur → gece sürüşü
const REELS5 = [
  "Ağrı'da oyun yaptık!",
  'Hem de dağıyla, sarayıyla, köyüyle!',
  "İn Doğubayazıt'ın caddelerine, bas gaza!",
  'Sür köyüne, kendi evinin önünde dur!',
  "Atla motora, Ağrı Dağı'na sür!",
  "Kar mı yağdı? 4x4'e geç, yola devam!",
  'Çalış, kazan, hayalindeki arabayı al!',
  'Gece oldu mu yak farları, şehir senin!',
  'Daha bitmedi, gece gündüz çalışıyoruz!',
  'Sen hangi köydensin? Yorumlara yaz!',
  'Rota Ağrı. Çok yakında.',
];
// 5. Reels'in tek diyaloğu (Kurmancî): birkaç söyleyiş okunur, en doğalı videoya girer. Kısa i → ı okunuşuyla yazılır.
const REELS5_APO = ['Lawo, hêdî bajo!', 'Lawo! Hêdî bajo, hêdî!', 'Hêdî bajo, lawo!'];
const REELS5_ADAM = ['Temam, apo!', 'Temam, temam, apo!', 'Temam, apo, temam!']; // kullanıcı: "erê erê" değil "temam apo"
// 6. Reels (2026-12-25, kullanıcı "Hepsini yaptık!" senaryosunu seçti): sekiz ilçe + Dayının Defteri
// 6. Reels'in yeni girişi (2026-12-25, Harun: "ağrıda oyun yaptık ile başlasın"): aynı ses ve tonla ayrı okunur; ses-reels6'daki öbür cümleler değişmez
const REELS6_GIRIS = ["Ağrı'da oyun yaptık!", 'Senin ilçen hangisi demiştik?', 'Hepsini yaptık!', "Doğubayazıt'ta sarayın önünden kalk,"];
// Harun (2026-12-25): "camiye meydan mı deniyor?" → yanlış anlaşılıyordu, "meydana in" yerine "merkeze in"; öbür iki cümle yalnız akış ve ton için okunur
const REELS6_MERKEZ = ["Eleşkirt'te kar bastırsın, sen durma!", "Hamur'da kümbeti gör, Tutak'ta köprüyü geç, Patnos'ta merkeze in!", 'Üstelik artık bir hikâyesi var!'];
const REELS6 = [
  'Senin ilçen hangisi demiştik?',
  'Hepsini yaptık!',
  "Doğubayazıt'ta sarayın önünden kalk,",
  "Diyadin'de kanyonun içine dal!",
  "Taşlıçay'da Balık Gölü'nün kıyısından geç,",
  "Merkez'de Murat'ı aş, şehre gir!",
  "Eleşkirt'te kar bastırsın, sen durma!",
  "Hamur'da kümbeti gör, Tutak'ta köprüyü geç, Patnos'ta merkeze in!",
  'Üstelik artık bir hikâyesi var!',
  'Dayından sana sekiz ilçe, sekiz söz kaldı. Tutabilir misin?',
  'Önce hangi ilçeye gidersin? Yorumlara yaz!',
  'Rota Ağrı. Çok yakında.',
];
export const CUMLELER = { starbucks: STARBUCKS, reels3: REELS3, reels4: REELS4, reels5: REELS5, reels6: REELS6, 'reels6-giris': REELS6_GIRIS, 'reels6-merkez': REELS6_MERKEZ, 'reels5-apo': REELS5_APO, 'reels5-adam': REELS5_ADAM }[LISTE] ?? ILK;
const STILLER = {
  dogal: 'Doğal konuşan, 25-32 yaşlarında, Türkçe konuşan genç bir adam. Spiker gibi değil, metin okuyor gibi değil: '
    + 'yaptığı bir şeyi arkadaşına heyecanla gösterir gibi, içten konuşuyor. Vurgular doğal, abartısız. '
    + 'İlk cümle hafif muzip, merak uyandıran bir soru. "Olur." kısa bir duraksamadan sonra, kendinden emin ve gülümseyerek. '
    + 'Sondan bir önceki cümle izleyiciye samimi bir çağrı. Son cümle "Rota Ağrı. Yakında." sakin ve kendinden emin.',
  // kullanıcı: "pazarlama şeklinde olsa" — oyun fragmanı / reklam seslendirmesi
  pazarlama: 'Türkçe konuşan profesyonel bir reklam ve oyun fragmanı seslendirmeni. Enerjik, tempolu, heyecan veren; her cümle bir vuruş gibi. '
    + 'İlk cümle "Ağrı\'da oyun mu olur demiştiniz?" meydan okuyan, merak uyandıran bir soru. "Olur!" hiç beklemeden, hemen ardından: kısa, güçlü, iddialı. '
    + 'Ortadaki sıralama (Lüks arabanı al…, Tırların arasından…, Yağmurda çamurda…, Arabana bin kendi köyüne…, Köy minibüsünü…, dozerle…, balona bin…) giderek yükselen, coşkulu bir tempo, cümleler arasında uzun duraksama yok. '
    + '"hatta kendi evine git" sıcak, gülümseyerek ve vurgulu. "Ve bu, daha sadece başlangıç." merak uyandıran, hafif gizemli. '
    + '"Şimdi sıra sende. Senin ilçen hangisi?" doğrudan izleyiciye, sıcak ve davetkâr. Son cümle "Rota Ağrı. Yakında." derin, ağır ve iddialı, bir fragman kapanışı gibi.',
};
STILLER.starbucks = 'Türkçe konuşan profesyonel bir reklam ve oyun fragmanı seslendirmeni. Enerjik, tempolu, heyecan veren; her cümle bir vuruş gibi. '
  + 'İlk cümle "Doğubayazıt\'ta Starbucks\'a gittik!" şaşırtan, eğlenceli, gülümseyerek ("Starbucks" Türkçe söylenir: Starbaks). '
  + 'Ortadaki yenilikler (Motosikletler geldi!, Arabanın içine geç…, İshak Paşa Sarayı baştan yapıldı., Artık içine de girebiliyorsun.) giderek yükselen coşkulu bir tempo, cümleler arasında uzun duraksama yok. '
  + '"Zindanına inmeye ne dersin?" alçak sesle, gizemli ve hafif ürkütücü. "Sonra Iğdır yoluna, Apo\'nun çay ocağına." sıcak ve samimi. '
  + 'Son cümle "Rota Ağrı. Çok yakında." derin, ağır ve iddialı, bir fragman kapanışı gibi.';
STILLER.reels3 = 'Türkçe konuşan profesyonel bir reklam ve oyun fragmanı seslendirmeni. Enerjik, tempolu, heyecan veren; her cümle bir vuruş gibi. '
  + 'İlk cümle "Bu oyunda sadece araba sürmüyorsun." merak uyandıran, hafif gizemli; sonu askıda kalır, devamı gelecekmiş gibi; aceleci değil. '
  + '"Ağrı\'dan başladık." gururlu ve kendinden emin. "Doğubayazıt, Ağrı merkez, Patnos ve daha niceleri." sayar gibi, giderek yükselen. '
  + '"Mahalle mahalle, köy köy, ev ev oyuna koyduk." her ikili kelime ayrı bir vuruş, sonda gururla. '
  + '"İster arabanı al, köyüne git." sıcak. "İster Apo\'dan nasihat dinle." samimi, hafif gülümseyerek. '
  + '"İstersen son model arabanla AVM\'nin önünde piyasa yap." muzip, havalı, gülümseyerek. '
  + '"Biraz aksiyon mu istiyorsun? Ava çık!" önce kışkırtan bir soru, "Ava çık!" güçlü ve heyecanlı. '
  + '"Avını sat, para kazan." hızlı ve net. "Çünkü bu arabaları sürmek lazım!" esprili, göz kırpar gibi. '
  + 'Son cümle "Rota Ağrı. Çok yakında." derin, ağır ve iddialı, bir fragman kapanışı gibi. Cümleler arasında uzun duraksama yok.';
STILLER.reels4 = 'Türkçe konuşan profesyonel bir reklam ve oyun fragmanı seslendirmeni. Enerjik, tempolu, heyecan veren; her cümle bir vuruş gibi. '
  + 'İlk cümle "Ağrı\'nın kışında köye çıkabilir misin?" meydan okuyan, kışkırtan bir soru. "Bir de oyunda dene!" hemen ardından, kısa, güçlü, gülümseyerek. '
  + '"Kar, çamur, buz." üç ayrı sert vuruş; "Yol senden güçlü." alçak ve tehditkâr. "Saplandın mı?" muzip; "Dört el\'e al, yüklen!" coşkulu ve güçlü (dört el: 4L, düşük vites). '
  + '"Çamur camı kapattı mı? Sil, devam et." hızlı ve kendinden emin. "Mevsim değişir, yol değişir." yavaş, sakin, sinematik bir geçiş. '
  + '"Çamların arasından," "köy yollarından," "çimenlerin üstünden dağa!" giderek yükselen tek bir coşkulu cümle gibi, sonu zirve. '
  + '"Sonbahar gelince," alçak ve gizemli; "çamur bu kez traktörü sınıyor." gerilimli. "Çıkacak mı?" kısa, merak uyandıran, sonu askıda. '
  + 'Son cümle "Rota Ağrı. Çok yakında." derin, ağır ve iddialı, bir fragman kapanışı gibi.';
// kullanıcı (2026-12-21): reels4 okuması "çok kötü, daha heyecanlı ve daha hızlı" → fragman / spor reklamı temposu
STILLER.reels4hizli = 'Türkçe konuşan, çok enerjik bir oyun fragmanı ve spor reklamı seslendirmeni. HIZLI konuş: normal konuşmadan belirgin biçimde hızlı, '
  + 'tempolu, adrenalin dolu. Her cümle bir vuruş: heceleri uzatma, cümle sonlarını düşürme, cümle içinde duraksama yapma. Ses yüksek, coşkulu, gülümseyen ve kışkırtan. '
  + '"Ağrı\'nın kışında köye çıkabilir misin?" meydan okuyan hızlı bir soru. "Bir de oyunda dene!" bağırır gibi coşkulu. "Kar, çamur, buz." üç hızlı sert vuruş, '
  + '"Yol senden güçlü." hemen ardından. "Saplandın mı? Dört el\'e al, yüklen!" (dört el: 4L) çok güçlü, haykırır gibi. "Çamur camı kapattı mı? Sil, devam et." hızlı ve havalı. '
  + '"Mevsim değişir, yol değişir." vurgulu. "Çamların arasından, köy yollarından, çimenlerin üstünden dağa!" bir solukta, giderek yükselen, sonu zirve. '
  + '"Sonbahar gelince, çamur bu kez traktörü sınıyor." gerilimli ve hızlı. "Çıkacak mı?" heyecanla. Son cümle "Rota Ağrı. Çok yakında." güçlü ve iddialı.';
STILLER.reels5 = 'Türkçe konuşan, çok enerjik, güler yüzlü bir reklam ve oyun fragmanı seslendirmeni; sesi genç, sıcak ve kendinden emin. HIZLI konuş: normal konuşmadan belirgin biçimde hızlı, '
  + 'tempolu, coşkulu. Her cümle bir vuruş: heceleri uzatma, cümle sonlarını düşürme, cümle içinde duraksama yapma. '
  + 'İlk cümle "Ağrı\'da oyun yaptık!" müjde verir gibi, gururlu ve patlayan bir coşkuyla. "Hem de dağıyla, sarayıyla, köyüyle!" bir solukta, yükselerek. '
  + '"bas gaza!", "kendi evinin önünde dur!", "Ağrı Dağı\'na sür!", "yola devam!" güçlü, izleyiciyi harekete çağıran vuruşlar. '
  + '"Kar mı yağdı?" muzip hızlı bir soru. "Çalış, kazan, hayalindeki arabayı al!" üç basamakta yükselen, sonu zirve. '
  + '"Gece oldu mu yak farları, şehir senin!" havalı, gülümseyen ve iddialı. "Daha bitmedi, gece gündüz çalışıyoruz!" coşkulu ve samimi. '
  + '"Sen hangi köydensin? Yorumlara yaz!" doğrudan izleyiciye, sıcak ve davetkâr. Son cümle "Rota Ağrı. Çok yakında." güçlü ve iddialı, fragman kapanışı gibi.';
// kullanıcı (2026-12-22) hızlı okumayı beğenmedi: ilk Reels'in 'pazarlama' tarifi, yalnız cümle adları bu metne uyduruldu
STILLER.reels5ilk = 'Türkçe konuşan profesyonel bir reklam ve oyun fragmanı seslendirmeni. Enerjik, tempolu, heyecan veren; her cümle bir vuruş gibi. '
  + 'İlk cümle "Ağrı\'da oyun yaptık!" müjde verir gibi gururlu, güçlü ve iddialı; hemen ardından "Hem de dağıyla, sarayıyla, köyüyle!" yükselerek. '
  + 'Ortadaki sıralama (İn Doğubayazıt\'ın caddelerine…, Sür köyüne…, Atla motora…, Kar mı yağdı?…, Çalış, kazan…) giderek yükselen, coşkulu bir tempo, cümleler arasında uzun duraksama yok. '
  + '"kendi evinin önünde dur" sıcak, gülümseyerek ve vurgulu. "Gece oldu mu yak farları, şehir senin!" havalı ve iddialı. '
  + '"Daha bitmedi, gece gündüz çalışıyoruz!" merak uyandıran, samimi. "Sen hangi köydensin? Yorumlara yaz!" doğrudan izleyiciye, sıcak ve davetkâr. '
  + 'Son cümle "Rota Ağrı. Çok yakında." derin, ağır ve iddialı, bir fragman kapanışı gibi.';
// kullanıcı (2026-12-22): "ses tonu çok kalın" → genç, parlak, ince ton; kapanış da derinleşmez
STILLER.reels5genc = 'Türkçe konuşan, 22-26 yaşlarında, güler yüzlü genç bir adam; sesi GENÇ, PARLAK ve İNCE tarafta (tenor), kalın ya da boğuk değil, göğüsten değil önden ve gülümseyerek konuşuyor. '
  + 'Reklam seslendirmeni gibi enerjik, tempolu ve heyecanlı; her cümle bir vuruş gibi, cümle sonları yukarıda kalır, uzun duraksama yok. '
  + 'İlk cümle "Ağrı\'da oyun yaptık!" sevinçten yerinde duramayan, müjde veren bir coşkuyla. Ortadaki sıralama giderek yükselir. '
  + '"kendi evinin önünde dur" sıcak ve gülümseyerek. "Gece oldu mu yak farları, şehir senin!" havalı ve muzip. "Daha bitmedi, gece gündüz çalışıyoruz!" samimi ve heyecanlı. '
  + '"Sen hangi köydensin? Yorumlara yaz!" doğrudan izleyiciye, sıcak. Son cümle "Rota Ağrı. Çok yakında." parlak, net ve iddialı; sesi kalınlaştırma.';
// 6. Reels: ilk Reels'in reklam tonu (ilk) ve 5. Reels'te seçilen genç, parlak ton (genc)
const REELS6_AKIS = '"Senin ilçen hangisi demiştik?" merak uyandıran, gülümseyen bir soru; "Hepsini yaptık!" hiç beklemeden hemen ardından, gururlu ve patlayan bir coşkuyla. '
  + 'İlçe sıralaması (Doğubayazıt, Diyadin, Taşlıçay, Merkez, Eleşkirt) tek solukta akan, her ilçede bir basamak yükselen bir yolculuk gibi; ilçe adları vurgulu ve tertemiz söylenir, cümleler arasında duraksama yok. '
  + '"Hamur\'da kümbeti gör, Tutak\'ta köprüyü geç, Patnos\'ta merkeze in!" üç hızlı vuruş, sonu zirve. "Üstelik artık bir hikâyesi var!" müjde verir gibi. '
  + '"Dayından sana sekiz ilçe, sekiz söz kaldı." sıcak ve merak uyandıran; "Tutabilir misin?" kışkırtan kısa bir soru. '
  + '"Önce hangi ilçeye gidersin? Yorumlara yaz!" doğrudan izleyiciye, sıcak ve davetkâr. ';
STILLER.reels6ilk = 'Türkçe konuşan profesyonel bir reklam ve oyun fragmanı seslendirmeni. Enerjik, tempolu, heyecan veren; her cümle bir vuruş gibi. ' + REELS6_AKIS
  + 'Son cümle "Rota Ağrı. Çok yakında." güçlü ve iddialı, bir fragman kapanışı gibi.';
STILLER['reels6-giris'] = 'Türkçe konuşan profesyonel bir reklam ve oyun fragmanı seslendirmeni. Enerjik, tempolu, heyecan veren; her cümle bir vuruş gibi. '
  + '"Ağrı\'da oyun yaptık!" videonun açılışı: gururlu, güçlü ve coşkulu bir müjde. ' + REELS6_AKIS.split('İlçe sıralaması')[0];
STILLER.reels6genc = 'Türkçe konuşan, 22-26 yaşlarında, güler yüzlü genç bir adam; sesi GENÇ, PARLAK ve İNCE tarafta (tenor), kalın ya da boğuk değil, önden ve gülümseyerek konuşuyor. '
  + 'Reklam seslendirmeni gibi enerjik, HIZLI ve heyecanlı; her cümle bir vuruş gibi, cümle sonları yukarıda kalır, heceleri uzatmaz. ' + REELS6_AKIS
  + 'Son cümle "Rota Ağrı. Çok yakında." parlak, net ve iddialı; sesi kalınlaştırma.';
const KURMANCI = 'native speaker of Northern Kurdish (Kurmanji) from the Serhed region (Bazîd / Doğubayazıt) with a natural Kurmanji village accent, not a Turkish accent.';
STILLER['reels5-apo'] = `A Kurdish man of about 60 who runs a small roadside tea stall, a ${KURMANCI} He has just knocked on the window of a young man's new car and tells him, like a caring father, to drive slowly. `
  + 'Clear, well articulated, full voice, warm and slightly teasing; natural lively speed, not slow, never whispering.';
STILLER['reels5-adam'] = `A cheerful Kurdish man of about 24 with a light, bright, youthful tenor voice (not deep), sitting in his new sports car, a ${KURMANCI} An old man has just told him to drive slowly. He answers "okay, uncle!" quickly, politely and cheerfully, `
  + 'with an innocent grin, although he is already about to floor it. Fast, light, comic, natural; not shouting.';
const STIL_AD = arg('--stil', 'dogal'), STIL = STILLER[STIL_AD];

// --ornek: yalnız bu sesle okunmuş deneme kaydı (ornek-<ses>.wav), bölme yapılmaz; seçilen ses sonra --ses ile asıl kayda okunur
const ORNEK = process.argv.includes('--ornek');
const HAM = path.join(DIR, ORNEK ? `ornek-${SES}${STIL_AD === 'dogal' ? '' : '-' + STIL_AD}.wav` : 'anlatim-ham.wav');
const wavYaz = (dosya, ornek, sr) => {
  const b = Buffer.alloc(44 + ornek.length * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + ornek.length * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22); b.writeUInt32LE(sr, 24); b.writeUInt32LE(sr * 2, 28); b.writeUInt16LE(2, 32);
  b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(ornek.length * 2, 40);
  for (let i = 0; i < ornek.length; i++) b.writeInt16LE(ornek[i], 44 + i * 2);
  fs.writeFileSync(dosya, b);
};
const wavOku = (dosya) => {
  const b = fs.readFileSync(dosya); let o = 12, sr = 24000;
  while (o < b.length) { const id = b.toString('ascii', o, o + 4), n = b.readUInt32LE(o + 4);
    if (id === 'fmt ') sr = b.readUInt32LE(o + 12);
    if (id === 'data') { const s = new Int16Array(n / 2); for (let i = 0; i < s.length; i++) s[i] = b.readInt16LE(o + 8 + i * 2); return { s, sr }; }
    o += 8 + n; }
  throw new Error('wav verisi yok');
};

if (!process.argv.includes('--yalniz-bol')) {
  const anahtar = fs.readFileSync(path.join(REELS, arg('--anahtar', '.gemini-key')), 'utf8').trim();
  const metin = CUMLELER.join(arg('--duraklama', 'uzun') === 'kisa' ? ' <short pause> ' : ' <long pause> '); // kısa: örnek dinletmek için akıcı
  const sesBul = (o) => { if (!o || typeof o !== 'object') return null; if (o.type === 'audio' && typeof o.data === 'string') return o.data;
    if (o.inlineData?.data) return o.inlineData.data; for (const v of Object.values(o)) { const s = sesBul(v); if (s) return s; } return null; };
  let veri = null;
  for (const model of [AYAR.model, AYAR.yedekModel]) {
    const r = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', headers: { 'x-goog-api-key': anahtar, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, input: [{ type: 'user_input', content: [{ type: 'text', text: metin, annotations: [{ type: 'speech_metadata', style: STIL }] }] }],
        response_format: { type: 'audio' }, generation_config: { speech_config: [{ voice: SES }] } }),
    });
    const govde = await r.text();
    if (r.ok) { veri = sesBul(JSON.parse(govde)); if (veri) { console.log(`ses: ${model} · ${SES}`); break; } }
    console.log(`${model}: ${r.status} ${govde.slice(0, 160)}`);
  }
  if (!veri) process.exit(1);
  const buf = Buffer.from(veri, 'base64');
  if (buf.toString('ascii', 0, 4) === 'RIFF') fs.writeFileSync(HAM, buf);
  else { const s = new Int16Array(buf.length / 2); for (let i = 0; i < s.length; i++) s[i] = buf.readInt16LE(i * 2); wavYaz(HAM, s, 24000); }
}

if (ORNEK) { console.log(`✓ ${HAM}`); process.exit(0); }
// cümlelere böl: en uzun N-1 sessizlik (10 ms pencerelerde ses eşiği)
const { s, sr } = wavOku(HAM), p = Math.round(sr * 0.01), sesli = [];
for (let i = 0; i + p <= s.length; i += p) { let t = 0; for (let j = i; j < i + p; j++) t += s[j] * s[j]; sesli.push(Math.sqrt(t / p) / 32768 > 0.012); }
const ilk = sesli.indexOf(true), son = sesli.lastIndexOf(true);
const bosluk = []; let k = null;
for (let w = ilk; w <= son; w++) { if (!sesli[w]) { if (k === null) k = w; } else if (k !== null) { bosluk.push([k, w]); k = null; } }
// --kesim 1.44,4.74,…: cümle sonlarının saniyeleri (o andaki sessizlik). Verilmezse en uzun N-1 sessizlik; ama cümle içi
// vurgu duraklamaları ("Evet… çok uğraştık", "Rota Ağrı. Yakında") cümle arasından uzun olabilir, o zaman elle verilir.
const KESIM = arg('--kesim', '')?.split(',').filter(Boolean).map((x) => Math.round(Number(x) * 100));
const secilen = KESIM?.length
  ? KESIM.map((w) => bosluk.reduce((en, g) => (Math.abs(g[0] - w) < Math.abs(en[0] - w) ? g : en)))
  : bosluk.sort((a, b) => (b[1] - b[0]) - (a[1] - a[0])).slice(0, CUMLELER.length - 1).sort((a, b) => a[0] - b[0]);
const sinirlar = [[ilk, secilen[0][0]], ...secilen.slice(0, -1).map((g, i) => [g[1], secilen[i + 1][0]]), [secilen.at(-1)[1], son + 1]];
const sureler = sinirlar.map(([a, b], i) => {
  const bas = Math.max(0, a - 3) * p, bit = Math.min(s.length, (b + 6) * p); // 30 ms önden, 60 ms arkadan pay
  wavYaz(path.join(DIR, `cumle-${i + 1}.wav`), s.subarray(bas, bit), sr);
  return { n: i + 1, metin: CUMLELER[i], sure: +((bit - bas) / sr).toFixed(2) };
});
fs.writeFileSync(path.join(DIR, 'sureler.json'), JSON.stringify(sureler, null, 1));
for (const x of sureler) console.log(`${String(x.n).padStart(2)}  ${x.sure.toFixed(2)} sn  ${x.metin}`);
console.log(`toplam ham: ${(s.length / sr).toFixed(1)} sn`);
