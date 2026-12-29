// Önsözün hazır (yedek) sürümü: ilçenin hikaye-<ilçe>.js dosyası yoksa ya da içinde onsoz yazılmamışsa ilk üç görev buradan kurulur.
// Yerler gerçek haritadan hesaplandı (araclar/hikaye-yer-uret.mjs yazar, araclar/hikaye-denetle.mjs denetler). Aynı kimlikler
// (onsoz-1, onsoz-2, onsoz-3) her ilçede kullanılır: oyuncu yarıda ilçe değiştirirse kaldığı görev yeni ilçede sürer.
//   onsozKur('hamur') → { kisiler, yerler, konusmalar, gorevler }   (HIKAYE.onsoz ile aynı biçim)
// YER: kisi (arabanın yanı) · oyuncu (yaya başladığı yer) · inis (adlı durak, yol üstü) · kalan (yolda kalan arabanın yolu) · araba · eczane · koy (yol üstü)

export const YER = {
  dogubayazit: { kisi: { x: -4050, z: -3039.5, yon: 2.29 }, oyuncu: { x: -4046.3, z: -3035.5, yon: -2.39 }, inis: { x: -3916.4, z: -2787.7, ad: 'Taksi durağı' }, inisKisi: { x: -3914.3, z: -2786.5, yon: -2.09 }, kalan: { x: -4470.8, z: -3208 }, araba: { x: -4473.92, z: -3203.74, yon: 0.94 }, kalanKisi: { x: -4477.2, z: -3205.1, yon: 2.36 }, eczane: { x: -4367.7, z: -3096.5 }, koy: { x: -8452.2, z: -4386.9, ad: 'Yanoba' }, koyKisi: { x: -8453.7, z: -4384.3, yon: 2.62 } },
  merkez: { kisi: { x: -1119.8, z: 127.2, yon: 2.88 }, oyuncu: { x: -1121.7, z: 132.4, yon: 2.79 }, inis: { x: 84, z: 100.5, ad: 'Çarşı Durağı' }, inisKisi: { x: 84, z: 104.5, yon: 3.14 }, kalan: { x: 184.6, z: -729.5 }, araba: { x: 190.3, z: -728.4, yon: 2.94 }, kalanKisi: { x: 191.8, z: -731.7, yon: -1.57 }, eczane: { x: 37.8, z: -258.6 }, koy: { x: 7326.6, z: 1425.3, ad: 'Yoncalı' }, koyKisi: { x: 7329.1, z: 1422.8, yon: -0.79 } },
  diyadin: { kisi: { x: -70.9, z: 25, yon: -1.82 }, oyuncu: { x: -71.3, z: 19.5, yon: 0.07 }, inis: { x: -411.8, z: -700.1, ad: 'Göl Mahallesi Durağı' }, inisKisi: { x: -416.1, z: -697.6, yon: 2.09 }, kalan: { x: -83.2, z: -81.7 }, araba: { x: -77.6, z: -81.9, yon: -3.11 }, kalanKisi: { x: -77.2, z: -85.5, yon: -1.31 }, eczane: { x: -84.1, z: -169.4 }, koy: { x: 2511, z: 5251.3, ad: 'Boyalan' }, koyKisi: { x: 2507.5, z: 5251.3, yon: 1.57 } },
  taslicay: { kisi: { x: 5.2, z: -105.2, yon: 2.09 }, oyuncu: { x: 8, z: -100.5, yon: -2.61 }, inis: { x: -303, z: -467, ad: 'Stat Durağı' }, inisKisi: { x: -300.2, z: -469.8, yon: -0.79 }, kalan: { x: -10.8, z: -260.6 }, araba: { x: -8.76, z: -257.45, yon: 2.14 }, kalanKisi: { x: -5.3, z: -258.7, yon: -2.36 }, eczane: { x: -13, z: -131.8 }, koy: { x: -3664.2, z: -1915.4, ad: 'Geçitveren' }, koyKisi: { x: -3667.2, z: -1917.1, yon: 1.05 } },
  eleskirt: { kisi: { x: 95.9, z: 162.5, yon: -0.52 }, oyuncu: { x: 101.8, z: 163.6, yon: -1.76 }, inis: { x: 443.8, z: 61, ad: 'Hastane Durağı' }, inisKisi: { x: 447.3, z: 61, yon: -1.57 }, kalan: { x: 229.2, z: 555.3 }, araba: { x: 223.8, z: 555.3, yon: 0, yatik: true }, kalanKisi: { x: 223.3, z: 558.8, yon: 1.83 }, eczane: { x: 182.1, z: 180.8 }, koy: { x: -2896.6, z: 3446.9, ad: 'Süzgeçli' }, koyKisi: { x: -2897.4, z: 3449.8, yon: 2.88 } },
  hamur: { kisi: { x: 63.4, z: -89.1, yon: 0.26 }, oyuncu: { x: 68.8, z: -92.8, yon: -0.96 }, inis: { x: 389.9, z: -81.6, ad: 'Hamur Kümbeti' }, inisKisi: { x: 390.8, z: -84.9, yon: -0.26 }, kalan: { x: -158.9, z: 73.8 }, araba: { x: -156, z: 78.1, yon: 2.16 }, kalanKisi: { x: -152.6, z: 76.9, yon: -2.36 }, eczane: { x: 61.9, z: -81.2 }, koy: { x: 3824.6, z: 688.6, ad: 'Sarıbuğday' }, koyKisi: { x: 3827.5, z: 687.8, yon: -1.31 } },
  tutak: { kisi: { x: 1, z: -3.5, yon: -0.28 }, oyuncu: { x: 0, z: -8.9, yon: 0.17 }, inis: { x: 119, z: 301.8, ad: 'Köprü Başı Durağı' }, inisKisi: { x: 119, z: 306.3, yon: 3.14 }, kalan: { x: -311.4, z: 64.9 }, araba: { x: -309.28, z: 61.36, yon: -1.75 }, kalanKisi: { x: -314, z: 59.7, yon: 0 }, eczane: { x: -138.5, z: 79.6 }, koy: { x: -4991.6, z: -1146.9, ad: 'Aşağı Külecik' }, koyKisi: { x: -4994.6, z: -1146.9, yon: 1.57 } },
  patnos: { kisi: { x: -56, z: -93.3, yon: -0.79 }, oyuncu: { x: -50.2, z: -90.3, yon: -2.04 }, inis: { x: -350.1, z: -233.7, ad: 'Taksi durağı' }, inisKisi: { x: -351.8, z: -230.7, yon: 2.62 }, kalan: { x: 436.9, z: 55.3 }, araba: { x: 437, z: 60.6, yon: 1.59 }, kalanKisi: { x: 440.5, z: 61.3, yon: -2.88 }, eczane: { x: 213.9, z: 24.8 }, koy: { x: -3482.7, z: -3755.2, ad: 'Gökoğlu' }, koyKisi: { x: -3480.2, z: -3757.7, yon: -0.79 } },
};

// ilçenin kişisi: karşılama sözü, yolda söylediği söz, ineceği yer (yönelme ekiyle)
export const KISI = {
  dogubayazit: { id: 'serif', ad: 'Şerif Usta', is: 'Tamirci', govde: 4, boya: ['#3f5872', '#3a3a3c', null], renk: '#7fb4e0', hitap: 'yeğenim', nereye: 'durağa', selam: 'Hoş geldin yeğenim. Arabayı çalıştırdım, sesi temiz. Seni bekliyordu.', yolda: 'Bir ses duyuyor musun? Duymuyorsun. Çünkü o sesi dün ben kestim.' },
  merkez: { id: 'gulizar', ad: 'Gülizar Abla', is: 'Otogar emanetçisi', govde: 6, boya: ['#5d4468', '#3c3a40', '#d8cfe0'], renk: '#c79bdc', hitap: 'yeğenim', nereye: 'çarşıya', selam: 'Hoş geldin yeğenim. Seni yürüyüşünden tanıdım, dayına çekmişsin.', yolda: 'Yirmi yıldır bir bavul bekletirim, sahibi gelmedi. Sen geldin ya, o da gelir.' },
  diyadin: { id: 'hidir', ad: 'Hıdır Emmi', is: 'Kaplıca bekçisi', govde: 1, boya: ['#5f6b4a', '#4a4036', null], renk: '#8fd0c4', hitap: 'yeğenim', nereye: 'Göl Mahallesi\'ne', selam: 'Hoş geldin yeğenim. Yol yormuştur, su iyi gelir. Ama önce şu işe bakalım.', yolda: 'Ben kaplıcanın bekçisiyim ama yüzme bilmem. Su da bilir bunu, bana ilişmez.' },
  taslicay: { id: 'sulo', ad: 'Sülo', is: 'Balıkçı', govde: 2, boya: ['#2f5d5a', '#37414d', null], renk: '#79c8e6', hitap: 'kardeşim', nereye: 'stat durağına', selam: 'Hoş geldin kardeşim. Gölden yeni indim, üstüm balık kokuyorsa kusura bakma.', yolda: 'Balık bekletilmez kardeşim. Söz de öyle, bekledikçe ağırlaşır.' },
  eleskirt: { id: 'yusuf', ad: 'Karcı Yusuf', is: 'Kar küreyici', govde: 2, boya: ['#a8562c', '#3b3f4a', null], renk: '#e39a63', hitap: 'yeğenim', nereye: 'hastane durağına', selam: 'Hoş geldin yeğenim. Yolları ben açarım ama bugün yol seni getirdi.', yolda: 'Kışın bir köyün yolu kapanır. O yolu sonra konuşuruz seninle.' },
  hamur: { id: 'bese', ad: 'Bese Nine', is: 'Kilimci', govde: 6, boya: ['#7a2f3a', '#40343a', '#e8dfcf'], renk: '#e2a24a', hitap: 'evlat', nereye: 'kümbete', selam: 'Hoş geldin evlat. Seni uzaktan seçtim. Göz bu, düğüm saya saya keskinleşti.', yolda: 'Kilimime bütün bu yolları dokudum. Ama yarısını kendim görmedim, evlat.' },
  tutak: { id: 'sait', ad: 'Sait Usta', is: 'Davulcu', govde: 1, boya: ['#7c3b2e', '#33363d', null], renk: '#e07f5f', hitap: 'yeğenim', nereye: 'köprü başına', selam: 'Hoş geldin yeğenim. Beklettiysem affet, ben her yere biraz geç kalırım.', yolda: 'Bir düğüne vaktinde varsam davul şaşırır. Sen yine de acele etme.' },
  patnos: { id: 'mirza', ad: 'Mirza', is: 'Kantarcı', govde: 3, boya: ['#4b5563', '#2f3238', null], renk: '#b9c86a', hitap: 'kardeşim', nereye: 'durağa', selam: 'Hoş geldin kardeşim. Kantara çıksan, yol yorgunluğun kaç kilo söylerim.', yolda: 'Terazi şaşarsa düzeltilir. Söz şaşarsa zor, kardeşim.' },
};

// önsözün ortak kişileri: hangi ilçede oynanırsa oynansın aynı
export const ONSOZ_KISILER = {
  kenan: { ad: 'Kenan Hoca', is: 'Köy öğretmeni', govde: 0, boya: ['#6d6a5a', '#3a3f4a', null], renk: '#a9c98f' },
  zeyno: { ad: 'Zeyno Ana', is: 'İlacını bekliyor', govde: 6, boya: ['#46603f', '#3f3a44', '#efe8da'], renk: '#e7a7a0' },
};

// köy yolunun ortak sözleri (onsoz-3): sekiz ilçede de ilçenin kendi satırından sonra gelir. Tuşla sürünce yol dakikalarca sürüyor, sözler yola yayılır.
// Yer, mevsim ve defterin sekiz sözü anılmaz (o "onsoz-defter" telefonunda açılır). Her satır tek başına anlaşılır: erken varan kalanını duymaz.
export const KOY_YOLU = [
  { ara: 35, kim: 'dayi', yazi: 'Telefon hâlâ açıkmış yeğenim. Kapatma, koltuğa koy da motoru dinleyeyim.' },
  { ara: 40, kim: 'dayi', yazi: 'Kırk yıl ben konuştum, araba dinledi. Şimdi o konuşuyor, ben dinliyorum.' },
  { ara: 35, kim: 'sen', yazi: 'Dayım telefonun ucunda benimle sürüyor. Arada bir "hop" diyor.' },
  { ara: 40, kim: 'dayi', yazi: 'Bizim kız "kiminle konuşuyorsun?" dedi. "Arabayla" dedim, şaşırmadı.' },
  { ara: 35, kim: 'dayi', yazi: 'Varınca emaneti verip kaçma yeğenim. İki çift laf et, asıl onu beklerler.' },
];

// yerler ve adımlar: metinler ayrı verilir (Doğubayazıt kendi metnini kullanır)
export function onsozGorevleri(ilce, veren) {
  const y = YER[ilce], K = KISI[ilce];
  const yerler = {
    'onsoz-inis': { ...y.inis, r: 15 }, 'onsoz-inis-kisi': y.inisKisi, 'onsoz-kalan': { ...y.kalan, ad: 'Yolda kalan araba', r: 16 }, 'onsoz-araba': { ...y.araba, ad: 'Yolda kalan araba' },
    'onsoz-eczane': { ...y.eczane, ad: 'Eczane', r: 14 }, 'onsoz-koy': { ...y.koy, ad: `${y.koy.ad} köyü`, r: 18 },
  };
  const ortak = { veren, arac: 'sedan', aracYazi: 'Dayının arabasına geç' }, araba = { ...y.araba, arac: 'sedan' };
  const gorevler = [
    { id: 'onsoz-1', ad: 'Dayının arabası', ozet: 'Dayının arabasını teslim al, bekleyeni yerine bırak.', odul: 120, ...ortak, adimlar: [
      { tur: 'konus', kisi: veren, konusma: 'onsoz-tanis', yazi: `Arabanın yanındaki ${K.ad} ile konuş` },
      { tur: 'yolcu', kisi: veren, yer: 'onsoz-inis', inis: 'onsoz-inis-kisi', yazi: `Yolcunu bırak: ${y.inis.ad}`, bitince: { soz: { kim: veren, yazi: `Eyvallah ${K.hitap}. Defter torpidoda, kaybetme.` } }, sohbet: [
        { kim: veren, yazi: 'Direksiyon sende yabancılık çekmedi. Dayın da böyle ağır ağır sürer.' },
        { kim: 'sen', yazi: 'Buralar değişmiş, tanıyamadım.' },
        { kim: veren, yazi: K.yolda },
      ] },
    ] },
    { id: 'onsoz-2', ad: 'Yolda kalan', ozet: 'Aküsü biten Kenan Hoca yolun kenarında bekliyor.', odul: 200, ...ortak, odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Kenan Hoca bunu unutmaz.' }], adimlar: [
      { tur: 'telefon', kisi: 'dayi', konusma: 'onsoz-yolda', bozukAraba: araba },
      { tur: 'git', yer: 'onsoz-kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Kenan Hoca\'ya git' },
      { tur: 'konus', kisi: 'kenan', konusma: 'onsoz-aku' },
      { tur: 'islem', yer: 'onsoz-araba', kip: 'yaya', eylem: 'Takviye kablosunu bağla', surerken: 'Kablo bağlanıyor, motor dönüyor', sn: 7 },
      { tur: 'konus', kisi: 'kenan', konusma: 'onsoz-ucret' },
    ] },
    { id: 'onsoz-3', ad: 'İlk söz', ozet: 'Zeyno Ana\'nın ilacını eczaneden al, köye yetiştir.', odul: 450, ...ortak, odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Kenan Hoca borcunu ödedi: +200 ₺' }], adimlar: [
      { tur: 'telefon', kisi: 'dayi', konusma: 'onsoz-ilac', bozukAraba: araba },
      { tur: 'yukle', yer: 'onsoz-eczane', yuk: { tur: 'ilac', adet: 1, ad: 'ilaç paketi' }, eylem: 'İlaç paketini al', sn: 2, yazi: 'Eczaneden ilaç paketini al' },
      { tur: 'git', yer: 'onsoz-koy', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: `İlacı yetiştir: ${y.koy.ad} köyü`, bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Dayım bu yolu gözü kapalı giderdi.' }, ...KOY_YOLU] },
      { tur: 'konus', kisi: 'zeyno', konusma: 'onsoz-teslim' },
      { tur: 'telefon', kisi: 'dayi', konusma: 'onsoz-defter' },
    ] },
  ];
  return { yerler, gorevler };
}

export function onsozKur(ilce) {
  const K = KISI[ilce], Y = YER[ilce]; if (!K || !Y) return null;
  const v = K.id, { yerler, gorevler } = onsozGorevleri(ilce, v);
  return {
    kisiler: { [v]: { ad: K.ad, is: K.is, govde: K.govde, boya: K.boya, renk: K.renk, yer: Y.kisi }, kenan: { ...ONSOZ_KISILER.kenan, yer: Y.kalanKisi }, zeyno: { ...ONSOZ_KISILER.zeyno, yer: Y.koyKisi } },
    yerler, gorevler,
    konusmalar: {
      'onsoz-tanis': [
        { kim: v, yazi: K.selam },
        { kim: v, yazi: 'Rıza Dayı\'n dizinden ameliyat oldu. Arabası artık sana emanet.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'a' }, { yazi: 'Dayım nasıl, iyi mi?', bayrak: { arabaSozu: 'dayim' }, git: 'b' }] },
        { etiket: 'a', kim: v, yazi: 'Bakarsın, bilirim. Dayın da ona hep "yol arkadaşım" derdi.', git: 'c' },
        { etiket: 'b', kim: v, yazi: 'İyi, iyi. Dizinden çok, direksiyondan uzak kaldığına yanıyor.' },
        { etiket: 'c', kim: 'sen', yazi: 'Torpidodaki şu defter ne?' },
        { kim: v, yazi: 'Dayının defteri. Kırk yıl kime ne söz verdiyse yazmış. Sonra bakarsın.' },
        { kim: v, yazi: `Al anahtarı. Hadi, beni de ${K.nereye} bırakıver.` },
      ],
      ...ortakKonusmalar(Y.koy.ad),
    },
  };
}
// telefon ve yol konuşmaları: bütün ilçelerde ortak
export const ortakKonusmalar = (koy) => ({
  'onsoz-yolda': [
    { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Arabaya bindin mi, ısındınız mı birbirinize?' },
    { kim: 'sen', yazi: 'Bindim dayı. Sesin iyi geliyor.' },
    { kim: 'dayi', yazi: 'Ses iyi, diz kötü. Dinle: Kenan Hoca aradı, aküsü bitmiş, yolda kalmış.' },
    { kim: 'dayi', yazi: 'Bagajda takviye kablosu var. Yolda kalanı bırakmayız biz, bir el atıver.' },
  ],
  'onsoz-aku': [
    { kim: 'kenan', yazi: 'Yarım saattir el ediyorum. Herkes korna çaldı, bir sen durdun.' },
    { kim: 'sen', yazi: 'Rıza Dayım yolladı hocam. Kablo bagajda.' },
    { kim: 'kenan', yazi: 'Demek yeğeni sensin. Sen kabloyu bağla, ben kontağı çevireyim.' },
  ],
  'onsoz-ucret': [
    { kim: 'kenan', yazi: 'Çalıştı! Derse yetişiyorum. Söyle bakalım, borcum ne?' },
    { sec: [{ yazi: 'İki yüz lira yeter hocam.', bayrak: { hocaPara: true }, git: 'a' }, { yazi: 'Yol arkadaşlığı bu, para istemez.', bayrak: { hocaYoldas: true }, git: 'b' }] },
    { etiket: 'a', kim: 'kenan', yazi: 'Helal olsun. Yolda kalana duran azaldı, sen durdun.', git: 'son' },
    { etiket: 'b', kim: 'kenan', yazi: 'Olur mu öyle şey? Peki. Ama ben borcu unutan adam değilim.' },
  ],
  'onsoz-ilac': [
    { kim: 'dayi', yazi: 'Hoca aradı, araba çalışmış. Eline sağlık yeğenim.' },
    { kim: 'dayi', yazi: 'Bir iş daha var, bu acele. Zeyno Ana\'nın ilacı eczanede kaldı, köyden inemiyor.' },
    { kim: 'sen', yazi: 'Alır götürürüm. Hangi köy?' },
    { kim: 'dayi', yazi: `${koy}. Eczaneye söyledim, paket hazır. Oyalanmadan eline değsin.` },
  ],
  'onsoz-teslim': [
    { kim: 'zeyno', yazi: 'Bu arabanın sesini tanırım. Rıza gelmedi ama yeğenini yollamış.' },
    { kim: 'sen', yazi: 'İlacın burada Zeyno Ana.' },
    { kim: 'zeyno', yazi: 'Dayın bana yıllar önce "ilacın bende" dedi. Bir kere aksatmadı.' },
    { kim: 'sen', yazi: 'Ben de aksatmam.' },
    { kim: 'zeyno', yazi: 'Kenan Hoca haber etti, "borcum var" dedi. Şu iki yüz lira senin.', bayrakVarsa: { hocaYoldas: true } },
    { kim: 'zeyno', yazi: 'Spas, evlat. Yolun açık olsun.' },
  ],
  'onsoz-defter': [
    { kim: 'dayi', yazi: 'Zeyno aradı, sesi gülüyordu. Defterdeki ilk sözü sen tuttun yeğenim.' },
    { kim: 'sen', yazi: 'Dayı, defterde sekiz ilçe, sekiz söz daha var.' },
    { kim: 'dayi', yazi: 'Var ya. Dizim el vermedi, hepsi yarım kaldı.' },
    { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacağını söylemişsin. Sözlere de öyle bak.', bayrakVarsa: { arabaSozu: 'bakarim' } },
    { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun, duydum. Sözleri de öyle sor, gönülden.', bayrakVarsa: { arabaSozu: 'dayim' } },
    { kim: 'sen', yazi: 'Nereden başlayayım?' },
    { kim: 'dayi', yazi: 'Kim yakınsa ondan. Söz tutuldukça defteri imzalasınlar. Acelesi yok, yolun açık olsun.' },
  ],
});
