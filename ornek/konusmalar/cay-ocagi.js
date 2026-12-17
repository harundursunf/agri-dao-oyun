// "Starbucks Doğubayazıt" çay ocağında Apo ile sohbet (Kurmancî, Serhed ağzı). Metin + Türkçe çeviri + ses tarifleri + akış.
// Sesler: node araclar/konusma-ses.mjs cay-ocagi → ornek/ses/konusma/cay-ocagi/<id>.mp3 (karakter başına tek Gemini isteği).
// Okunuş (soz): Kurmancî kısa "i" Türkçe "ı" gibi okunur; Gemini'ye giden metinde i → ı yazılır (C:\KürtçeReels yöntemi).
// Apo uydurma bir karakterdir; gerçek büfe sahibi adına konuşmaz. Altyazılar kayıtta söylenene uydurulmuştur (Apo "dîwar",
// "şeker", "ji min ra" dedi; ses-dinle ile denetlendi, 2026-12-17).

const K = 'native speaker of Northern Kurdish (Kurmanji) from the Serhed region (Bazîd / Doğubayazıt) with a natural Kurmanji village accent, not a Turkish accent.';
const I = ' In Kurmanji the short vowel "i" sounds like Turkish "ı" (a short, central vowel).';

export const KISILER = {
  apo: {
    ad: 'APO', renk: '#f0b64a', ses: 'Algenib', portre: 'kasketli',
    stil: `A Kurdish man of about 68, a ${K} He runs a tiny roadside tea stall at the foot of Mount Ararat and chats with a young traveller over samovar tea. Warm, hospitable and fatherly, a little gravelly, unhurried natural conversational pace, a smile in his voice. "Ha ha!" is a short, genuine chuckle. He is proud and playful about the Starbucks sign, calm and a little wistful about the mountain. The very first line "Lawo, were çayekê vexwe!" is called out loudly and cheerfully from a distance.${I}`,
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
  o5:  { kim: 'oyuncu', ku: 'Çiyayê Agirî ji vir çiqas xweş xuya dike!', tr: 'Ağrı Dağı buradan ne güzel görünüyor!' },
  o6:  { kim: 'oyuncu', ku: 'Divê ez herim, apo.', tr: 'Gitmem lazım amca.' },
  a6:  { kim: 'apo', ku: 'Ha ha! Salên berê min bi henekî ev nav li dîwar nivîsand.', tr: 'Ha ha! Yıllar önce bu adı şakadan duvara yazdım.' },
  a7:  { kim: 'apo', ku: 'Digotin li Amerîkayê qehwexaneyeke mezin bi vî navî heye. Min jî got: çima li Bazîdê tune be?', tr: 'Amerika\'da bu adda büyük bir kahvehane var diyorlardı. Ben de dedim: Bazîd\'de neden olmasın?' },
  o7:  { kim: 'oyuncu', ku: 'Qehwe jî heye?', tr: 'Kahve de var mı?' },
  a8:  { kim: 'apo', ku: 'Na, lawo! Li vir tenê çaya semawerê heye. Starbucksê me bi çayê dixebite!', tr: 'Yok oğlum! Burada sadece semaver çayı var. Bizim Starbucks çayla çalışır!' },
  a9:  { kim: 'apo', ku: 'Niha her kes tê, li ber dîwar wêne dikişîne. Tu jî wêneyekî bikişîne!', tr: 'Artık herkes gelip duvarın önünde fotoğraf çekiyor. Sen de bir tane çek!' },
  a10: { kim: 'apo', ku: 'Ew Çiyayê Agirî ye. Kalên me digotin, carekê agir jê derketiye, loma navê wî Agirî ye.', tr: 'O Ağrı Dağı. Büyüklerimiz derdi ki bir zamanlar ondan ateş çıkmış, adı o yüzden Agirî.' },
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
      { c: 'o5', git: 'dag', bir: true },
      { c: 'o6', git: (d) => (d.seker === 'yok' || d.seker === 'reddetti' ? 'rica' : 'veda') },
    ],
  },
  yazi: { soyle: ['a6', 'a7', 'o7', 'a8', 'a9'], kamera: { a6: 'cephe', a7: 'cephe', a9: 'cephe' }, eylem: 'fotoIpucu', konu: true, git: 'konular' },
  dag: { soyle: ['a10', 'a11'], kamera: { a10: 'dag', a11: 'dag' }, konu: true, sec: [{ c: 'o8', git: 'dagYol' }, { c: 'o9', git: 'dagSonra' }] },
  dagYol: { soyle: ['a12'], eylem: 'durupinarYolu', git: 'konular' },
  dagSonra: { soyle: ['a13'], git: 'konular' },

  rica: { soyle: ['a15', 'a16'], sec: [{ c: 'o10', git: 'ricaEvet' }, { c: 'o11', git: 'ricaHayir' }] },
  ricaEvet: { soyle: ['a17'], eylem: 'sekerGorevi', git: 'veda' },
  ricaHayir: { soyle: ['a18'], eylem: 'sekerRet', git: 'veda' },
  veda: { soyle: ['a19'], kamera: { a19: 'genis' }, son: true },
};
