// "Starbucks Doğubayazıt" çay ocağında Apo ile sohbet (Kurmancî, Serhed ağzı). Metin + Türkçe çeviri + ses tarifleri + akış.
// Sesler: node araclar/konusma-ses.mjs cay-ocagi → ornek/ses/konusma/cay-ocagi/<id>.mp3 (karakter başına tek Gemini isteği).
// Okunuş (soz): Kurmancî kısa "i" Türkçe "ı" gibi okunur; Gemini'ye giden metinde i → ı yazılır (C:\KürtçeReels yöntemi).
// Apo uydurma bir karakterdir; gerçek büfe sahibi adına konuşmaz. Altyazılar kayıtta söylenene uydurulmuştur (Apo "dîwar",
// "şeker", "ji min ra" dedi; ses-dinle ile denetlendi, 2026-12-17).

const K = 'native speaker of Northern Kurdish (Kurmanji) from the Serhed region (Bazîd / Doğubayazıt) with a natural Kurmanji village accent, not a Turkish accent.';
const I = ' In Kurmanji the short vowel "i" sounds like Turkish "ı" (a short, central vowel).';

export const KISILER = {
  apo: {
    // Ses: KürtçeReels anlatıcısı (Enceladus), net ve doğal hızda; kullanıcı 2026-12-17 örneği onayladı ("bu hızda bu tonda")
    ad: 'APO', renk: '#f0b64a', ses: 'Enceladus', portre: 'kasketli',
    stil: `A Kurdish man of about 60 who runs a small roadside tea stall, a ${K} He chats with a young traveller over tea. He speaks CLEARLY and DISTINCTLY so that every word is easy to understand: well articulated, full voice, never whispering, never mumbling. Natural, lively conversational speed, not slow. Only short, natural pauses between sentences, no long silences. Warm, friendly and fatherly, with a smile in his voice. The first line "Lawo, were çayekê vexwe!" is called out cheerfully to someone a few metres away.${I}`,
    // grup başına ek tarif (konusma-ses.mjs her grubu ayrı istekte okutur)
    grupStil: { hikaye: 'Now he tells an old Kurdish folk tale. He keeps exactly the same clear voice and the same natural speed, only a little more expressive; "Hebû tune bû" is the traditional opening. The three pieces of advice at the end are calm and fatherly; the last line "Û li rê hêdî bajo, lawo!" is affectionate.' },
  },
  oyuncu: {
    ad: 'TU', renk: '#7cc8ff', ses: 'Puck', portre: 'genc',
    stil: `A friendly young Kurdish man of about 22, a ${K} A traveller who stopped at a roadside tea stall; polite, curious and relaxed, talking respectfully and warmly to an old man he calls "apo". Natural conversational pace, never shouting.${I}`,
  },
};

// Gemini'ye giden okunuş: kısa i → ı; marka adı yöre söyleyişiyle
export const okunus = (ku) => ku.replace(/Starbucks/g, 'Starbaks').replace(/i/g, 'ı');

export const CUMLELER = {
  a0:  { kim: 'apo', ku: 'Lawo, were çayekê vexwe!', tr: 'Oğlum, gel bir çay iç!' },
  a1:  { kim: 'apo', ku: 'Bi xêr hatî, lawo! Were, rûne. Çayeke germ vexwe.', tr: 'Hoş geldin oğlum! Gel otur. Sıcak bir çay iç.' },
  o1:  { kim: 'oyuncu', ku: 'Sax bî, apo. Tu çawa yî?', tr: 'Sağ ol amca. Nasılsın?' },
  a2:  { kim: 'apo', ku: 'Şikir ji Xwedê re, baş im. Tu ji ku derê têyî?', tr: 'Allah\'a şükür iyiyim. Nereden geliyorsun?' },
  o2:  { kim: 'oyuncu', ku: 'Ez ji Bazîdê têm.', tr: 'Doğubayazıt\'tan geliyorum.' },
  o3:  { kim: 'oyuncu', ku: 'Ez diçim Îdirê.', tr: 'Iğdır\'a gidiyorum.' },
  a3:  { kim: 'apo', ku: 'Bazîd xweş e, lê hewaya vir paqijtir e.', tr: 'Bazîd güzeldir ama buranın havası daha temiz.' },
  a4:  { kim: 'apo', ku: 'Rêya Îdirê dirêj e, lê bi vê çayê xweş dibe.', tr: 'Iğdır yolu uzundur ama bu çayla güzelleşir.' },
  a5:  { kim: 'apo', ku: 'Fermo, çaya te. Germ e, hêdî vexwe.', tr: 'Buyur, çayın. Sıcak, yavaş iç.' },
  o4:  { kim: 'oyuncu', ku: 'Apo, ev nivîsa li ser dîwêr çi ye? Starbucks?', tr: 'Amca, duvardaki bu yazı ne? Starbucks?' },
  o5:  { kim: 'oyuncu', ku: 'Grîdax ji vir çiqas xweş xuya dike!', tr: 'Grîdax (Ağrı Dağı) buradan ne güzel görünüyor!' },
  o6:  { kim: 'oyuncu', ku: 'Divê ez herim, apo.', tr: 'Gitmem lazım amca.' },
  a6:  { kim: 'apo', ku: 'Ha ha! Salên berê min bi henekî ev nav li dîwar nivîsand.', tr: 'Ha ha! Yıllar önce bu adı şakadan duvara yazdım.' },
  a7:  { kim: 'apo', ku: 'Digotin li Amerîkayê qehwexaneyeke mezin bi vî navî heye. Min jî got: çima li Bazîdê tune be?', tr: 'Amerika\'da bu adda büyük bir kahvehane var diyorlardı. Ben de dedim: Bazîd\'de neden olmasın?' },
  o7:  { kim: 'oyuncu', ku: 'Qehwe jî heye?', tr: 'Kahve de var mı?' },
  a8:  { kim: 'apo', ku: 'Na, lawo! Li vir tenê çaya semawerê heye. Starbucksê me bi çayê dixebite!', tr: 'Yok oğlum! Burada sadece semaver çayı var. Bizim Starbucks çayla çalışır!' },
  a9:  { kim: 'apo', ku: 'Niha her kes tê, li ber dîwar wêne dikişîne. Tu jî wêneyekî bikişîne!', tr: 'Artık herkes gelip duvarın önünde fotoğraf çekiyor. Sen de bir tane çek!' },
  a10: { kim: 'apo', ku: 'Ew Grîdax e. Kalên me digotin, carekê agir jê derketiye, loma jê re Agirî jî dibêjin.', tr: 'O Grîdax (Ağrı Dağı). Büyüklerimiz derdi ki bir zamanlar ondan ateş çıkmış, o yüzden ona Agirî da derler.' },
  a11: { kim: 'apo', ku: 'Û keştiya Nûh pêxember… Hinek dibêjin li Cûdî ye, hinek dibêjin li vir e, li nêzîkî Meşarê.', tr: 'Ve Nuh Peygamber\'in gemisi… Kimi Cudi\'de der, kimi burada, Meşar\'ın (Üzengili) yakınında der.' },
  o8:  { kim: 'oyuncu', ku: 'Ez dixwazim biçim wê derê.', tr: 'Oraya gitmek istiyorum.' },
  o9:  { kim: 'oyuncu', ku: 'Belkî rojekê.', tr: 'Belki bir gün.' },
  a12: { kim: 'apo', ku: 'Rê li aliyê başûr e. Li nexşeyê binêre, lawo.', tr: 'Yol güney tarafında. Haritaya bak oğlum.' },
  a13: { kim: 'apo', ku: 'Çiya her dem li vir e, li benda te ye.', tr: 'Dağ hep burada, seni bekliyor.' },
  a14: { kim: 'apo', ku: 'Tiştekî din heye, lawo?', tr: 'Başka bir şey var mı oğlum?' },
  a15: { kim: 'apo', ku: 'Lawo, berî ku tu biçî, daxwazeke min ji te heye.', tr: 'Oğlum, gitmeden önce senden bir ricam var.' },
  a16: { kim: 'apo', ku: 'Şekerê min xilas bûye. Heke tu vegerî Bazîdê, ji çarşiyê ji min ra kîsikek şekir bîne.', tr: 'Şekerim bitti. Bazîd\'e dönersen çarşıdan bana bir torba şeker getir.' },
  o10: { kim: 'oyuncu', ku: 'Baş e, apo, ez ê bînim.', tr: 'Tamam amca, getiririm.' },
  o11: { kim: 'oyuncu', ku: 'Niha nikarim, bibore.', tr: 'Şimdi yapamam, kusura bakma.' },
  a17: { kim: 'apo', ku: 'Xwedê ji te razî be!', tr: 'Allah senden razı olsun!' },
  a18: { kim: 'apo', ku: 'Ne xem e, lawo.', tr: 'Dert etme oğlum.' },
  a19: { kim: 'apo', ku: 'Rêya te vekirî be! Dîsa were.', tr: 'Yolun açık olsun! Yine gel.' },
  a20: { kim: 'apo', ku: 'Ha, dîsa tu hatî! Bi xêr hatî. Rûne, çay amade ye.', tr: 'Ha, yine geldin! Hoş geldin. Otur, çay hazır.' },
  o12: { kim: 'oyuncu', ku: 'Apo, min şekir anî.', tr: 'Amca, şekeri getirdim.' },
  a21: { kim: 'apo', ku: 'Destê te sax be, lawo! Êdî çaya te her dem li ser min e.', tr: 'Eline sağlık oğlum! Artık çayın hep benden.' },
  a22: { kim: 'apo', ku: 'Şeker hê nehat? Ne xem e, çay bê şekir jî xweş e!', tr: 'Şeker daha gelmedi mi? Dert etme, çay şekersiz de güzel!' },

  // Hikâye: "Sê şîret" (Üç öğüt). Anadolu ve Ortadoğu'da yaygın halk hikâyesi; Kurmancî anlatım bu oyun için yazıldı.
  o13: { kim: 'oyuncu', ku: 'Apo, çîrokekê ji min re bêje.', tr: 'Amca, bana bir hikâye anlat.' },
  a23: { kim: 'apo', grup: 'hikaye', ku: 'Baş e, lawo. Guh bide.', tr: 'Peki oğlum. Dinle.' },
  a24: { kim: 'apo', grup: 'hikaye', ku: 'Hebû tune bû, xortekî feqîr hebû. Ji bo kar ji gundê xwe derket, çû welatekî dûr.', tr: 'Bir varmış bir yokmuş, fakir bir delikanlı varmış. İş için köyünden çıkmış, uzak bir diyara gitmiş.' },
  a25: { kim: 'apo', grup: 'hikaye', ku: 'Bîst salan li cem axayekî xebitî. Dema ku vegeriya, axê jê re got: Tu pereyê xwe dixwazî, an sê şîretan?', tr: 'Yirmi yıl bir ağanın yanında çalışmış. Dönerken ağa ona sormuş: Paranı mı istersin, yoksa üç öğüt mü?' },
  a26: { kim: 'apo', grup: 'hikaye', ku: 'Xortî got: Ez şîretan dixwazim. Axê got: Yek, rêya mezin bernede. Du, tiştê ku ne karê te be, pirs neke. Sê, hêrsa xwe heta sibê bihêle.', tr: 'Delikanlı: Öğütleri isterim, demiş. Ağa demiş ki: Bir, ana yoldan ayrılma. İki, seni ilgilendirmeyeni sorma. Üç, öfkeni sabaha bırak.' },
  a27: { kim: 'apo', grup: 'hikaye', ku: 'Li rê hevalan got: Em ji rêya kurt biçin. Xortî qebûl nekir. Wê şevê, li rêya kurt, rêbiran li wan xistin.', tr: 'Yolda arkadaşları: Kestirmeden gidelim, demiş. Delikanlı kabul etmemiş. O gece kestirme yolda eşkıyalar onları basmış.' },
  a28: { kim: 'apo', grup: 'hikaye', ku: 'Şev bû, gihîşt mala xwe. Li pencerê nihêrî: jina wî li cem xortekî ciwan rûniştiye.', tr: 'Gece olmuş, evine varmış. Pencereden bakmış: karısı genç bir delikanlının yanında oturuyor.' },
  a29: { kim: 'apo', grup: 'hikaye', ku: 'Hêrs bû, destê wî çû ser xencerê. Lê şîreta sêyem hate bîra wî. Heta sibê sebir kir.', tr: 'Öfkelenmiş, eli hançerine gitmiş. Ama üçüncü öğüt aklına gelmiş. Sabaha kadar sabretmiş.' },
  a30: { kim: 'apo', grup: 'hikaye', ku: 'Sibê jina wî got: Lawo, rabe, bavê te vegeriyaye! Ew xort kurê wî bû.', tr: 'Sabah karısı: Oğlum kalk, baban dönmüş! demiş. O delikanlı kendi oğluymuş.' },
  a31: { kim: 'apo', grup: 'hikaye', ku: 'Lawo, ev sê şîret ji bo te jî ne. Rêya mezin bernede, ya ku ne karê te be pirs neke, û hêrsa xwe heta sibê bihêle.', tr: 'Oğlum, bu üç öğüt senin için de. Ana yoldan ayrılma, seni ilgilendirmeyeni sorma, öfkeni sabaha bırak.' },
  o14: { kim: 'oyuncu', ku: 'Xwedê ji te razî be, apo. Ez ê ji bîr nekim.', tr: 'Allah senden razı olsun amca. Unutmayacağım.' },
  a32: { kim: 'apo', grup: 'hikaye', ku: 'Û li rê hêdî bajo, lawo!', tr: 'Ve yolda yavaş sür oğlum!' },
  // Öğüt isteme (tanıtım videosu 2, 2026-12-17): oyuncu öğüt ister, Apo "Baş e, lawo. Guh bide." (a23) deyip üç öğüdü verir
  o15: { kim: 'oyuncu', ku: 'Apo, şîretekê li min bike.', tr: 'Amca, bana bir öğüt ver.' },
};

// Akış. Düğüm: { soyle: [id] | (d) => [id], sec: [{ c: id, git, bir }], git: düğüm | (d) => düğüm, eylem: ad, kamera: { id: çekim } }
// d: kayıt { ziyaret, seker: 'yok' | 'istendi' | 'alindi' | 'verildi' | 'reddetti', gorulen: { konu: true } } ve bu sohbetteki seçimler.
// Seçeneklerde "bir": seçildikten sonra bu sohbette yeniden çıkmaz. Kamera çekimleri konusma.js'te (cephe, dag, masa, genis).
export const AKIS = {
  giris: (d) => (d.ziyaret > 0 ? 'tekrar' : 'ilk'),

  ilk: { soyle: ['a1', 'o1', 'a2'], kamera: { a1: 'genis' }, sec: [{ c: 'o2', git: 'bazid' }, { c: 'o3', git: 'idir' }] },
  bazid: { soyle: ['a3'], git: 'cay' },
  idir: { soyle: ['a4'], git: 'cay' },
  cay: { eylem: 'cayKoy', soyle: ['a5'], kamera: { a5: 'masa' }, git: 'konular' },

  tekrar: {
    soyle: (d) => (d.seker === 'alindi' ? ['a20', 'o12', 'a21'] : d.seker === 'istendi' ? ['a20', 'a22'] : ['a20']),
    kamera: { a20: 'genis' },
    eylem: 'cayKoy',
    sonra: (d) => { if (d.seker === 'alindi') d.eylem('sekerTeslim'); },
    git: 'konular',
  },

  konular: {
    soyle: (d) => (d.konuSayisi > 0 ? ['a14'] : []),
    sec: [
      { c: 'o4', git: 'yazi', bir: true },
      { c: 'o5', git: 'dag', bir: true }, // Grîdax: Serhed'de Ağrı Dağı (kullanıcı istedi, 2026-12-17)
      { c: 'o13', git: 'hikaye', bir: true },
      { c: 'o6', git: (d) => (d.seker === 'yok' || d.seker === 'reddetti' ? 'rica' : 'veda') },
    ],
  },
  yazi: { soyle: ['a6', 'a7', 'o7', 'a8', 'a9'], kamera: { a6: 'cephe', a7: 'cephe', a9: 'cephe' }, eylem: 'fotoIpucu', konu: true, git: 'konular' },
  dag: { soyle: ['a10', 'a11'], kamera: { a10: 'dag', a11: 'dag' }, konu: true, sec: [{ c: 'o8', git: 'dagYol' }, { c: 'o9', git: 'dagSonra' }] },
  dagYol: { soyle: ['a12'], eylem: 'durupinarYolu', git: 'konular' },
  dagSonra: { soyle: ['a13'], git: 'konular' },

  hikaye: {
    soyle: ['a23', 'a24', 'a25', 'a26', 'a27', 'a28', 'a29', 'a30', 'a31', 'o14', 'a32'],
    kamera: { a24: 'dag', a25: 'genis', a28: 'genis', a30: 'genis' },
    konu: true, git: 'konular',
  },
  rica: { soyle: ['a15', 'a16'], sec: [{ c: 'o10', git: 'ricaEvet' }, { c: 'o11', git: 'ricaHayir' }] },
  ricaEvet: { soyle: ['a17'], eylem: 'sekerGorevi', git: 'veda' },
  ricaHayir: { soyle: ['a18'], eylem: 'sekerRet', git: 'veda' },
  veda: { soyle: ['a19'], kamera: { a19: 'genis' }, son: true },
};
