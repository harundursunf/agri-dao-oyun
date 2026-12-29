// Hikâye içeriği: Diyadin (ilçenin kişisi: Hıdır Emmi). Biçim hikaye-motor.js'in başında, denetim: node araclar/hikaye-denetle.mjs diyadin
// Kişiler ve olaylar kurgudur. Hıdır Emmi'nin "su iyi gelir" sözü ağız alışkanlığıdır, sağlık bilgisi değildir. Gerçek bilgilerin kaynağı satırın yanında:
// "Polat" = traverten köprüleri makalesi (araclar/ilce/diyadin/KAYNAKLAR.md).
// Merak: otuz yıllık bekçinin sırtı neden hep suya dönük? (diyadin-2'de ressam fark eder, diyadin-3'te çözülür)

import { KOY_YOLU } from './hikaye-onsoz.js';

const KANYON_INIS = { x: -513.5, z: 142.5, yon: 2.6 }; // asma köprünün başı, nehrin yanı (diyadin-kanyon.js ASMA, DURAK)

export const HIKAYE = {
  ilce: 'diyadin',
  kisi: 'hidir',
  kisiler: {
    hidir: { ad: 'Hıdır Emmi', is: 'Kaplıca bekçisi', govde: 1, boya: ['#5f6b4a', '#4a4036', null], renk: '#8fd0c4', yer: { x: -1896.5, z: 5192, yon: -1.31 } }, // Köprüçermik kaplıcasının yolu (diyadin-kaplica.js KAPLICA_YER)
    bedir: { ad: 'Bedir Amca', is: 'Tavlada altı diyen', govde: 4, boya: ['#7b5a3c', '#3c4048', null], renk: '#e0a96d', yer: { x: -1514.2, z: 5781.8, yon: -0.52 } }, // Göğebakan
    sakir: { ad: 'Şakir Amca', is: 'Tavlada bir diyen', govde: 2, boya: ['#4a5f7a', '#46423c', null], renk: '#8db4e2', yer: { x: -4425.5, z: 6087.4, yon: -0.52 } }, // Taşbasamak
    leman: { ad: 'Leman', is: 'Ressam, misafir', govde: 7, boya: ['#b5533c', '#2f3b46', null], renk: '#f0a58f', yer: { x: -1909.1, z: 5149, yon: -1.31 } },
  },
  yerler: {
    kaplica: { x: -1899.4, z: 5192.8, ad: 'Köprüçermik kaplıcası', r: 15 },
    'kaplica-inis': { x: -1898.4, z: 5184.2, yon: -1.31 },
    gogebakan: { koy: 'Göğebakan' },
    tasbasamak: { koy: 'Taşbasamak' },
    kudret: { x: -2073.4, z: 4769.7, ad: 'Yolun üstü', r: 14 }, // köprünün tam üstü; adı bilerek söylenmez (diyadin-kopru.js TASKOPRU_YER)
    'kudret-inis': { x: -2068, z: 4771, yon: -1.31, ad: 'Leman\'ın yanı' },
    koprucermik: { x: -1971.3, z: 5045.1, ad: 'Köprüçermik Köprüsü', r: 14 },
    'koprucermik-inis': { x: -1968.4, z: 5044.3, yon: -1.31, ad: 'Leman\'ın yanı' },
    kanyon: { x: -510.1, z: 135.9, ad: 'Murat Kanyonu', r: 15 },
    'kanyon-inis': KANYON_INIS,
    'asma-orta': { x: -530.3, z: 152.8, ad: 'Asma köprünün ortası', r: 4 },
    havlucu: { x: -76.4, z: 21, ad: 'Çarşının başındaki dükkân', r: 12 },
    havuz: { x: -1912.7, z: 5150, ad: 'Havuzun başı', r: 14 },
    'havuz-hidir': { x: -1915.9, z: 5151.1, yon: 1.9, ad: 'Hıdır Emmi' },
    'havuz-sakir': { x: -1914.9, z: 5154.1, yon: 1.9 },
    'havuz-bedir': { x: -1917.4, z: 5146.7, yon: 1.9 },
  },

  gorevler: [
    {
      id: 'diyadin-1', ad: 'Su iyi gelir', veren: 'hidir', ozet: 'Üç yıldır küs iki arkadaşı evlerinden al, sarsmadan kaplıcaya getir.', odul: 900,
      adimlar: [
        { tur: 'konus', kisi: 'hidir', konusma: 'su-iyi' },
        { tur: 'konus', kisi: 'bedir', konusma: 'bedir-kapi', yazi: 'Göğebakan\'a git, Bedir Amca ile konuş' },
        { tur: 'yolcu', kisi: 'bedir' },
        {
          tur: 'git', yer: 'tasbasamak', dur: true, kip: 'arac', yazi: 'Taşbasamak\'a geç, Şakir Amca\'yı al',
          sohbet: [
            { kim: 'bedir', yazi: 'Zar altıydı. Sormadın ama söylüyorum.' },
            { kim: 'sen', yazi: 'Şakir Amca bir demiş.' },
            { kim: 'bedir', yazi: 'Der. Gözlüğü cebindeydi o gün. Takmadı, çünkü altı olduğunu biliyordu.' },
            { kim: 'sen', yazi: 'İyi oynar mıydı bari?' },
            { kim: 'bedir', yazi: 'Çok iyi oynar. Ama bunu ona söyleme.' },
          ],
        },
        { tur: 'konus', kisi: 'sakir', konusma: 'on-koltuk' },
        { tur: 'yolcu', kisi: 'sakir' },
        {
          tur: 'indir', kisi: ['bedir', 'sakir'], yer: 'kaplica', inis: 'kaplica-inis', memnuniyet: true, yazi: 'İkisini kaplıcaya götür, sarsma',
          sohbet: [
            { kim: 'bedir', yazi: 'Söyle ona, camı kapatsın. Dizime rüzgâr vuruyor.' },
            { kim: 'sakir', yazi: 'Söyle ona, cam zaten kapalı.' },
            { kim: 'sen', yazi: 'İkiniz de birbirinizi duyuyorsunuz.' },
            { kim: 'sakir', yazi: 'Duyuyoruz. Konuşmuyoruz, o ayrı.' },
            { kim: 'bedir', yazi: 'Söyle ona, bu sefer doğru dedi.' },
          ],
        },
        { tur: 'konus', kisi: 'hidir', konusma: 'varis' },
      ],
    },
    {
      id: 'diyadin-2', ad: 'Köprünün altı', veren: 'hidir', ozet: 'Ressam Leman üç gündür taş köprüyü arıyor. Köprüyü ve kanyonu göster.', odul: 900,
      sart: { bitti: ['diyadin-1'] },
      adimlar: [
        { tur: 'konus', kisi: 'hidir', konusma: 'misafir' },
        {
          tur: 'yolcu', kisi: 'leman', yer: 'kudret', inis: 'kudret-inis', yazi: 'Leman\'la kasaba yolundan git, işaretli yerde dur',
          sohbet: [
            { kim: 'leman', yazi: 'Işık çok güzel! Biraz hızlı… yok, yavaş. Köprüyü kaçırmayalım.' },
            { kim: 'sen', yazi: 'Kaçmaz, merak etmeyin.' },
          ],
        },
        { tur: 'konus', kisi: 'leman', konusma: 'kopru-nerede' },
        { tur: 'yolcu', kisi: 'leman', yer: 'koprucermik', inis: 'koprucermik-inis', bayrakVarsa: { diyadinResim: 'koprucermik' }, yazi: 'Öbür taş köprüye geç' },
        { tur: 'bekle', yer: 'kudret-inis', kip: 'yaya', sn: 9, bayrakVarsa: { diyadinResim: 'kudret' }, yazi: 'Leman çizerken yanında bekle', bitince: { soz: { kim: 'leman', yazi: 'Bitti! Altından nehir geçiyor, üstünden biz. Çok ayıp ettim bu köprüye.' } } },
        { tur: 'bekle', yer: 'koprucermik-inis', kip: 'yaya', sn: 9, bayrakVarsa: { diyadinResim: 'koprucermik' }, yazi: 'Leman çizerken yanında bekle', bitince: { soz: { kim: 'leman', yazi: 'Bitti! Altında sarkıtlar varmış, onları da çizdim. Görmeden.' } } }, // Kaynak: Polat (Köprüçermik Köprüsü'nün altında sarkıtlar)
        {
          tur: 'yolcu', kisi: 'leman', yer: 'kanyon', inis: 'kanyon-inis', yazi: 'Leman\'ı kanyona, asma köprünün başına götür',
          sohbet: [
            { kim: 'leman', yazi: 'Hıdır Emmi\'yi de çizdim. Üç gün, üç resim.' },
            { kim: 'sen', yazi: 'Kendisi gördü mü?' },
            { kim: 'leman', yazi: 'Gösteremedim. Bir tuhaflık var: üçünde de sırtı suya dönük.' },
            { kim: 'sen', yazi: 'Bekçidir, kapıya bakıyordur.' },
            { kim: 'leman', yazi: 'Üç gün mü? Terliği bile ıslanmadı.' },
          ],
        },
        { tur: 'konus', kisi: 'leman', konusma: 'olcek' },
        { tur: 'git', yer: 'asma-orta', kip: 'yaya', r: 4, yazi: 'Asma köprünün ortasına yürü' },
        { tur: 'bekle', yer: 'asma-orta', kip: 'yaya', r: 5, sn: 8, yazi: 'Kımıldama, Leman seni çiziyor', bitince: { soz: { kim: 'leman', yazi: 'Oldu! Gelin bakın, sizi de koydum.' } } },
        { tur: 'konus', kisi: 'leman', konusma: 'resimler' },
      ],
    },
    {
      id: 'diyadin-3', ad: 'Hıdır Emmi\'nin sırrı', veren: 'hidir', ozet: 'Otuz yıllık bekçinin herkesten sakladığı bir şey var.', odul: 1400, imza: true,
      sart: { bitti: ['diyadin-2'] },
      adimlar: [
        { tur: 'konus', kisi: 'hidir', konusma: 'sir' },
        {
          tur: 'yolcu', kisi: 'hidir', yer: 'kanyon', inis: 'kanyon-inis', yazi: 'Hıdır Emmi\'yi kanyona, nehrin yanına indir',
          sohbet: [
            { kim: 'hidir', yazi: 'Yavaş sür. Acelemiz yok, nehir bir yere kaçmaz.' },
            { kim: 'sen', yazi: 'Yavaş gidiyorum zaten.' },
            { kim: 'hidir', yazi: 'Daha yavaş git. Hava da serinledi sanki. Serinlemedi mi?' },
            { kim: 'sen', yazi: 'Serinlemedi Hıdır Emmi.' },
            { kim: 'hidir', yazi: 'Çoraplarım da yeni. Başka gün mü gelsek?' },
          ],
        },
        { tur: 'konus', kisi: 'hidir', konusma: 'kiyi' },
        { tur: 'yolcu', kisi: 'hidir' },
        { tur: 'yukle', yer: 'havlucu', yuk: { tur: 'havlu', adet: 1, ad: 'havlu ve terlik' }, eylem: 'Havlu ve terlik al', sn: 3, yazi: 'Çarşıdan havlu ve terlik al', bitince: { soz: { kim: 'hidir', yazi: 'Mavisini istemiştim. Neyse, su renge bakmaz.' } } },
        {
          tur: 'indir', kisi: 'hidir', yer: 'havuz', inis: 'havuz-hidir', yazi: 'Hıdır Emmi\'yi kendi suyuna götür', depo: true, // kanyon + çarşı + dönüş 13,5 km: depo çarşıda dolar
          kisiler: { sakir: 'havuz-sakir', bedir: 'havuz-bedir' },
          sohbet: [
            { kim: 'hidir', yazi: 'Sen dükkândayken depoyu doldurttum. Artık "benzin yok" da diyemem.' },
            { kim: 'sen', yazi: 'Başka bahanen kaldı mı?' },
            { kim: 'hidir', yazi: 'Bir tane vardı, onu da unuttum.' },
            { kim: 'sen', yazi: '"Su iyi gelir" lafını kimden duydun sen?' },
            { kim: 'hidir', yazi: 'Benden önceki bekçiden. Sonradan öğrendim, o da hiç girmemiş.' },
          ],
        },
        { tur: 'konus', kisi: 'sakir', konusma: 'bekleyenler' },
        { tur: 'islem', yer: 'havuz-hidir', kip: 'yaya', eylem: 'Hıdır Emmi\'nin koluna gir', surerken: 'Bir ayağı suda, öbürü daha düşünüyor', sn: 8, bitince: { soz: { kim: 'hidir', yazi: 'Sıcakmış bu! Otuz yıldır bana kimse sıcak demedi!' } } }, // Kaynak: Polat (Köprüçermik suyu 45–50 °C)
        { tur: 'konus', kisi: 'hidir', konusma: 'imza' },
      ],
    },
  ],

  konusmalar: {
    'su-iyi': [
      { kim: 'hidir', yazi: 'Geldin mi yeğenim? Su iyi gelir, buyur derdim ama önce bir sözümüz var.' },
      { kim: 'hidir', yazi: 'Şakir\'le Bedir\'i kaplıcaya getirecektik. Rıza\'nın dizi bozuldu, söz yarım kaldı.' },
      { kim: 'sen', yazi: 'Ben getiririm. Evleri nerede?' },
      { kim: 'hidir', yazi: 'Bedir Göğebakan\'da, Şakir Taşbasamak\'ta. Yalnız şunu bil: üç yıldır küsler.' },
      { kim: 'sen', yazi: 'Ne oldu ki?' },
      { kim: 'hidir', yazi: 'Tavla. Zar masadan düştü, biri altı dedi, biri bir dedi. O gün bugün konuşmazlar.' },
      { kim: 'hidir', yazi: 'İkisinin de dizi ağrır. Çukura girersen ikisi de söylenir, ama ayrı ayrı.' },
    ],
    'bedir-kapi': [
      { kim: 'bedir', yazi: 'Hıdır mı yolladı? Havlum omzumda, sabahtan beri hazırım.' },
      { kim: 'sen', yazi: 'Buyur Bedir Amca. Yolda Şakir Amca\'yı da alacağız.' },
      { kim: 'bedir', yazi: 'Al, araba senin. Ama ben onunla konuşmam, baştan söyleyeyim.' },
      { kim: 'sen', yazi: 'Hiç mi?' },
      { kim: 'bedir', yazi: 'Hiç. Lazım olursa sana söylerim, sen ona söylersin.' },
    ],
    'on-koltuk': [
      { kim: 'sakir', yazi: 'Hoş geldin evlat. Önde oturan kim? Tanıyamadım.' },
      { kim: 'bedir', yazi: 'Söyle ona, üç yılda gözü iyice bozulmuş.' },
      { kim: 'sakir', yazi: 'Söyle ona, orası benim yerimdi.' },
      { sec: [{ yazi: 'Şakir Amca, öne sen geç.', bayrak: { diyadinKoltuk: 'sakir' }, git: 'a' }, { yazi: 'Bedir Amca otursun, sen arkaya buyur.', bayrak: { diyadinKoltuk: 'bedir' }, git: 'b' }] },
      { etiket: 'a', kim: 'bedir', yazi: 'Geçsin. Ama koltuğu geri yatırmasın, arkada ben varım.', git: 'c' },
      { etiket: 'b', kim: 'sakir', yazi: 'Olur. Ben de arkadan ensesini seyrederim, ne kadar ağarmış görürüm.' },
      { etiket: 'c', kim: 'sakir', yazi: 'Hadi sür, su soğumasın.' },
      { kim: 'sen', yazi: 'O su soğumaz Şakir Amca.' },
    ],
    varis: [
      { kim: 'sakir', yazi: 'Bir kere bile sarsılmadık. Bedir, senin dizin nasıl?', bayrakVarsa: { 'diyadin-1-memnun': true } },
      { kim: 'bedir', yazi: 'Yerinde duruyor. Şakir, sen az önce bana mı sordun?', bayrakVarsa: { 'diyadin-1-memnun': true } },
      { kim: 'sakir', yazi: 'Şu çukurda "Bedir, tutun!" diye bağırdım. Ağzımdan kaçtı.', bayrakVarsa: { 'diyadin-1-memnun': false } },
      { kim: 'bedir', yazi: 'Tutundum. Üç yıl sonra bana ilk lafın bu oldu.', bayrakVarsa: { 'diyadin-1-memnun': false } },
      { kim: 'hidir', yazi: 'Konuştular! Rıza bunu duysa ameliyatlı diziyle halay çeker.' },
      { kim: 'bedir', yazi: 'Koltuğu da geri yatırmadı, hakkını yemeyeyim.', bayrakVarsa: { diyadinKoltuk: 'sakir' } },
      { kim: 'sakir', yazi: 'Ensesini seyrettim. Benden çok ağarmış, içim rahatladı.', bayrakVarsa: { diyadinKoltuk: 'bedir' } },
      { kim: 'sakir', yazi: 'Konuştuk da, o zar birdi.' },
      { kim: 'bedir', yazi: 'Altıydı.' },
      { kim: 'hidir', yazi: 'Tavlayı havuzun başına kurarım. Siz önce suya girin, su iyi gelir.' },
    ],
    misafir: [
      { kim: 'hidir', yazi: 'Yeğenim, şu yukarıda, havuzların orada duran misafirim ressam. Adı Leman.' },
      { kim: 'hidir', yazi: 'Üç gündür taş köprüyü arıyor. Her gün üstünden geçip geri dönüyor.' },
      { kim: 'sen', yazi: 'Üstünden geçtiğini bilmiyor mu?' },
      { kim: 'hidir', yazi: 'Söylemedim. Kendi bulsun istedim, bulamadı. Sen götür de bitsin bu iş.' },
      { kim: 'sen', yazi: 'Olur. Kanyonu da gösteririm.' },
      { kim: 'hidir', yazi: 'Göster. Boyasına da su iyi gelir.' },
    ],
    'kopru-nerede': [
      { kim: 'leman', yazi: 'Neden durduk? Köprü nerede?' },
      { kim: 'sen', yazi: 'Üstündeyiz.' },
      { kim: 'leman', yazi: 'Nasıl üstündeyiz? Ben üç gündür buradan geçiyorum!' },
      { kim: 'sen', yazi: 'Kudret Köprüsü bu. Yapan eden yok, kayanın altını nehir oymuş. Yol da üstünden geçiyor.' }, // Kaynak: Polat (doğal taş köprü; Taşbasamak–Diyadin yolu üstünden geçer)
      { kim: 'leman', yazi: 'Köprünün üstünde köprü aramışım. Peki nereden çizeyim?' },
      { sec: [{ yazi: 'Burada kalın, üstünden çizin.', bayrak: { diyadinResim: 'kudret' }, git: 'a' }, { yazi: 'Öbür taş köprüye geçelim, yakın.', bayrak: { diyadinResim: 'koprucermik' }, git: 'b' }] }, // Kaynak: Polat (iki köprünün arası 300 m)
      { etiket: 'a', kim: 'leman', yazi: 'Tamam. Ayağımın altındaki şeyi ilk defa çizeceğim.', git: 'son' },
      { etiket: 'b', kim: 'leman', yazi: 'Bir tane daha mı var? Üç gün de onu arardım ben.' },
    ],
    olcek: [
      { kim: 'leman', yazi: 'Bu kayaları kim dizmiş böyle? Kâğıda sığmıyor.' },
      { kim: 'sen', yazi: 'Kâğıdı dik tutun.' },
      { kim: 'leman', yazi: 'Tuttum, yine sığmıyor. Büyük olduğu anlaşılsın diye yanına küçük bir şey lazım.' },
      { kim: 'sen', yazi: 'Mesela?' },
      { kim: 'leman', yazi: 'Mesela siz. Asma köprünün ortasında durur musunuz?' },
      { kim: 'sen', yazi: 'O köprü sallanıyor.' },
      { kim: 'leman', yazi: 'Sallanın, olur. Ben sallanmadan çizerim.' },
    ],
    resimler: [
      { kim: 'leman', yazi: 'Bakın, köprünün ortasındaki şu minicik nokta sizsiniz.' },
      { kim: 'sen', yazi: 'Biraz büyük çizseydiniz beni.' },
      { kim: 'leman', yazi: 'O zaman kanyon küçülürdü.' },
      { kim: 'leman', yazi: 'Bu da üstünden çizdiğim köprü. Köprü görünmüyor, yalnız yol var. Adını "Üç Gün" koydum.', bayrakVarsa: { diyadinResim: 'kudret' } },
      { kim: 'leman', yazi: 'Bu da öbür taş köprü. Üstüne sizin arabayı da çizdim, boş kalmasın.', bayrakVarsa: { diyadinResim: 'koprucermik' } },
      { kim: 'sen', yazi: 'Hıdır Emmi\'nin resimleri ne olacak?' },
      { kim: 'leman', yazi: 'Onları siz verin, ben çekiniyorum. Söyleyin, bir kere de yüzünü suya dönsün.' },
    ],
    sir: [
      { kim: 'sen', yazi: 'Ressam bunları yolladı Hıdır Emmi. Üçü de sensin.' },
      { kim: 'hidir', yazi: 'Üçünde de sırtım suya dönük. Vay ressam, yakaladı beni.' },
      { sec: [{ yazi: 'Neyi yakalamış?', bayrak: { diyadinSir: 'sordum' }, git: 'a' }, { yazi: 'Yoksa suya hiç girmedin mi?', bayrak: { diyadinSir: 'bildim' }, git: 'b' }] },
      { etiket: 'a', kim: 'hidir', yazi: 'Otuz yıldır bu suyun bekçisiyim. Bir kere girmedim yeğenim.', git: 'c' },
      { etiket: 'b', kim: 'hidir', yazi: 'Yavaş söyle, duyan olur! Otuz yıldır bekçiyim, bir kere girmedim.' },
      { etiket: 'c', kim: 'sen', yazi: 'Neden?' },
      { kim: 'hidir', yazi: 'Yüzme bilmem. İlk yıl söylemeye utandım, sonra da çok geç oldu.' },
      { kim: 'hidir', yazi: 'Herkese "su iyi gelir" dedim. Gelir mi, ben nereden bileyim?' },
      { kim: 'sen', yazi: 'Bugün öğrenirsin o zaman.' },
      { kim: 'hidir', yazi: 'Burada olmaz, gören olur. Beni kanyona indir, nehrin kıyısında deneyelim.' },
    ],
    kiyi: [
      { kim: 'hidir', yazi: 'Bu su yürüyor yeğenim.' },
      { kim: 'sen', yazi: 'Nehir bu, akar.' },
      { kim: 'hidir', yazi: 'Benim suyum yerinde durur. Otuz yıldır tanışırız. Bununla daha yeni tanıştık.' },
      { kim: 'sen', yazi: 'Dönelim mi?' },
      { kim: 'hidir', yazi: 'Dönelim. Gireceksem kendi suyuma girerim. Ama önce çarşıya uğra.' },
      { kim: 'sen', yazi: 'Çarşıda ne var?' },
      { kim: 'hidir', yazi: 'Havlu var. Otuz yıl kaplıcada durdum, bir havlum yok.' },
    ],
    bekleyenler: [
      { kim: 'sakir', yazi: 'Geç kaldın Hıdır. Yerini tuttuk.' },
      { kim: 'hidir', yazi: 'Siz nereden biliyorsunuz?' },
      { kim: 'bedir', yazi: 'Otuz yıldır biliyoruz. Terliğin hiç ıslanmadı ki.' },
      { kim: 'hidir', yazi: 'Niye söylemediniz öyleyse?' },
      { kim: 'sakir', yazi: 'Sen söylersin diye bekledik.' },
      { kim: 'bedir', yazi: 'Bekçilik senden bulaştı.' },
      { kim: 'hidir', yazi: 'Yeğenim, sen koluma gir. Ben gözümü kapatacağım.' },
    ],
    imza: [
      { kim: 'hidir', yazi: 'Su iyi geliyormuş yeğenim.' },
      { kim: 'sen', yazi: 'Otuz yıldır söylüyordun zaten.' },
      { kim: 'hidir', yazi: 'Söylüyordum. Şimdi biliyorum.' },
      { kim: 'hidir', yazi: 'Bir de yüzüme vurmadın, sordun. Rıza da öyle yapardı.', bayrakVarsa: { diyadinSir: 'sordum' } },
      { kim: 'hidir', yazi: 'Bir bakışta bildin beni. Rıza\'dan saklamıştım, senden saklayamadım.', bayrakVarsa: { diyadinSir: 'bildim' } },
      { kim: 'sakir', yazi: 'Hıdır, çıkacaksan havluyu ver, benimki ıslandı.' },
      { kim: 'hidir', yazi: 'Şakir burada, Bedir burada, ben de girdim. Söz tamam. Ver defteri, elim ıslak, imza dağılacak.' },
      { kim: 'hidir', yazi: 'Yirmi yıl önce bir sabah Rıza sekizimizi evimizden tek tek almıştı. Bugün aklıma o geldi.' },
    ],
  },

  // ───── önsöz: ilk üç görev. Yerler hikaye-onsoz.js YER.diyadin ile aynı (denetlenmiş); köy Göğebakan: yolu kanyonu ve taş köprüyü görür, Hıdır Emmi'ye 1 km
  onsoz: {
    kisiler: {
      hidir: { ad: 'Hıdır Emmi', is: 'Kaplıca bekçisi', govde: 1, boya: ['#5f6b4a', '#4a4036', null], renk: '#8fd0c4', yer: { x: -70.9, z: 25, yon: -1.82 } }, // çarşının başı, arabanın yanı
      songul: { ad: 'Songül Abla', is: 'Domates taşır', govde: 6, boya: ['#a8443a', '#3b3a40', '#f0d9a8'], renk: '#f08f7a', yer: { x: -77, z: -121.4, yon: -0.9 } },
      halit: { ad: 'Halit Dede', is: 'Eski çoban', govde: 2, boya: ['#8a8478', '#3d3a35', null], renk: '#c9c19a', yer: { x: -1452.3, z: 5809.6, yon: -0.26 } },
    },
    yerler: {
      'araba-yani': { x: -72.5, z: 24, ad: 'Dayının arabası' }, // oyunun başladığı yer
      durak: { x: -411.8, z: -700.1, ad: 'Göl Mahallesi Durağı', r: 15 },
      'durak-kaldirim': { x: -416.1, z: -697.6, yon: 2.09 },
      kalan: { x: -83, z: -120, ad: 'Songül\'ün kamyoneti', r: 16 },
      'songul-kamyonet': { x: -75.8, z: -126, yon: -3.11, ad: 'Songül\'ün kamyoneti' },
      gozlukcu: { x: 138.6, z: 32, ad: 'Gözlükçü', r: 14 },
      bakkal: { x: -118.9, z: -250.3, ad: 'Bakkal', r: 14 },
      'halit-ev': { x: -1453, z: 5812, ad: 'Göğebakan köyü', r: 18 },
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Su ona da iyi gelir', veren: 'hidir', ozet: 'Arabayı Hıdır Emmi\'den teslim al, tozunu yıka, onu durağa bırak.', odul: 120,
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'hidir', konusma: 'tanis', yazi: 'Arabanın yanındaki Hıdır Emmi ile konuş', esya: [{ tur: 'kova', x: -71.9, z: 22.6, yon: 0.6 }] },
          { tur: 'islem', yer: 'araba-yani', kip: 'yaya', eylem: 'Arabayı yıka', surerken: 'Toz akıyor, altından araba çıkıyor', sn: 7, bitince: { soz: { kim: 'hidir', yazi: 'Bak nasıl parladı! Sıra bende: beni Göl Mahallesi durağına at, kaplıcanın minibüsü kaçmasın.' } } },
          {
            tur: 'yolcu', kisi: 'hidir', yer: 'durak', inis: 'durak-kaldirim', esya: null, yazi: 'Hıdır Emmi\'yi Göl Mahallesi durağına bırak',
            sohbet: [
              { kim: 'hidir', yazi: 'Yol yormuştur seni. Su iyi gelir.' },
              { kim: 'sen', yazi: 'Yorgunluğa mı?' },
              { kim: 'hidir', yazi: 'Her şeye. Geçen gün lastiği patlayana da dedim, kızdı.' },
            ],
            bitince: { soz: { kim: 'hidir', yazi: 'Eyvallah yeğenim. Defter torpidoda, kaybetme. Adım içinde.' } },
          },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Kaçan domatesler', veren: 'hidir', ozet: 'Songül Abla\'nın kamyonetinden yola domates saçılmış. Biri basmadan topla.', odul: 200,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Songül Abla bunu bir kenara yazdı.' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: { x: -75.8, z: -126, yon: -3.11, arac: 'kamyonet' } },
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan Songül Abla\'ya git' },
          { tur: 'konus', kisi: 'songul', konusma: 'domates' },
          {
            tur: 'topla', ad: 'domates', nesne: 'domates', eylem: 'Domatesi al', yazi: 'Yola saçılan domatesleri topla',
            yerler: [
              { x: -79.5, z: -118.8, soz: { kim: 'songul', yazi: 'Onu bırakma, kasanın en irisiydi!' } }, { x: -79.7, z: -125 }, { x: -73.2, z: -116.2 }, // Çarşı Durağı -77.7, -110: sundurması kamerayı kapatır, ona yaklaşma
              { x: -71.6, z: -121.6, soz: { kim: 'songul', yazi: 'O mu? O hep kaçar. Bu üçüncü.' } }, { x: -74.6, z: -130.2 }, { x: -79.5, z: -134.4 },
            ],
            bitince: { soz: { kim: 'songul', yazi: 'Ezileni ayır, menemen olur. Şimdi şu kapağı bağlayalım, öbürleri heveslenmesin.' } },
          },
          { tur: 'islem', yer: 'songul-kamyonet', kip: 'yaya', eylem: 'Arka kapağı iple bağla', surerken: 'İki düğüm attın, Songül Abla üçüncüyü istiyor', sn: 5 },
          { tur: 'konus', kisi: 'songul', konusma: 'borc' },
        ],
      },
      {
        id: 'onsoz-3', ad: 'Torunun mektubu', veren: 'hidir', ozet: 'Halit Dede\'nin gözlüğünü ve mektubunu al, torunu aramadan Göğebakan\'a yetiştir.', odul: 450,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true }, odul: 650, neden: 'Songül Abla borcunu ödedi: +200 ₺' }, { bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda yaptığın iyilik geri döndü: +200 ₺' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'gozluk', bozukAraba: { x: -75.8, z: -126, yon: -3.11, arac: 'kamyonet' } },
          { tur: 'yukle', yer: 'gozlukcu', yuk: { tur: 'koli', adet: 1, ad: 'gözlük' }, eylem: 'Gözlüğü al', sn: 2, yazi: 'Gözlükçüden Halit Dede\'nin gözlüğünü al' },
          { tur: 'yukle', yer: 'bakkal', yuk: { tur: 'koli', adet: 2, ad: 'gözlük ve mektup' }, eylem: 'Mektubu al', sn: 2, yazi: 'Mektup bakkalda, onu da al' },
          { tur: 'git', yer: 'halit-ev', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: 'Gözlüğü yetiştir: Göğebakan köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Torunu ne yazmış acaba? Zarfı ışığa tuttum, hiçbir şey görünmüyor.' }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'halit', konusma: 'gozluk-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'hidir', yazi: 'Hoş geldin yeğenim! Bu arabayı üç gündür bekliyorum. Bekçiyim ya, kaçırmadım.' },
        { kim: 'hidir', yazi: 'Rıza\'nın dizi ameliyatlı. Direksiyonu yasakladılar, anahtarı sana yolladı.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'a' }, { yazi: 'Dayım nasıl, ağrısı var mı?', bayrak: { arabaSozu: 'dayim' }, git: 'b' }] },
        { etiket: 'a', kim: 'hidir', yazi: 'Sen gözünü yoldan ayırma, arabaya o da yeter.', git: 'c' },
        { etiket: 'b', kim: 'hidir', yazi: 'Dizi iyi, canı sıkkın. Kırk yıllık koltuğundan kalktı, kolay mı?' },
        { etiket: 'c', kim: 'sen', yazi: 'Torpidoda bir defter gördüm.' },
        { kim: 'hidir', yazi: 'Söz defteri o. Rıza kime ne söz verdiyse yazmış. Ben de varım içinde, sıramı beklerim.' },
        { kim: 'hidir', yazi: 'Ama önce şu tozu yıkayalım, kova hazır. Su iyi gelir, arabaya da iyi gelir.' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Yeğenim, ben dayın. Hıdır sana "su iyi gelir" dedi mi?', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Arabaya bindin mi, ısındınız mı birbirinize?', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Dedi dayı. Bana da arabaya da.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'sen', yazi: 'Bindim dayı. Sesin iyi geliyor.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Demese merak ederdim. Dinle: Songül aradı, kamyonetinin arka kapağı açılmış.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Ses iyi, diz kötü. Dinle: Songül aradı, kamyonetinin arka kapağı açılmış.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Domatesler yola yuvarlanmış. Yolda kalanı bırakmayız biz, biri basıp salça etmeden yetiş.' },
      ],
      domates: [
        { kim: 'songul', yazi: 'Dur, basma! Bastığın her domatesi tanırım ben.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı. Kaç tane kaçtı?' },
        { kim: 'songul', yazi: 'Saymaya durmadılar ki! Sen topla, ben kasaları tutayım.' },
      ],
      borc: [
        { kim: 'songul', yazi: 'Bak nasıl kapandı! Pazar kurulmadan varırım. Söyle, borcum ne?' },
        { sec: [{ yazi: 'İki yüz lira yeter Songül Abla.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Para istemem, yolda kalana durulur.', bayrak: { hocaYoldas: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'songul', yazi: 'Al, hakkın. Bugün domatesten iyi kazandın.', git: 'son' },
        { etiket: 'yoldas', kim: 'songul', yazi: 'Öyle mi? Peki. Ama ben kimsenin hakkını tezgâhta bırakmam, bilesin.' },
      ],
      gozluk: [
        { kim: 'dayi', yazi: 'Songül aradı. Domatesler sağ, kendisi de sağ, sırayla söyledi.', bayrakVarsa: { onsoz2Burada: true } },
        { kim: 'dayi', yazi: 'Duydum, yolda birine el uzatmışsın. Eline sağlık yeğenim.', bayrakVarsa: { onsoz2Burada: false } },
        { kim: 'sen', yazi: 'Sevindim. Sırada ne var dayı?' },
        { kim: 'dayi', yazi: 'Halit Dede\'nin gözlüğü tamirden çıktı. Bakkalda da torunundan bir mektup bekliyor.' },
        { kim: 'dayi', yazi: 'Torun birazdan arayıp "okudun mu dede?" diye soracak. Dede "göremedim" demeye utanır.' },
        { kim: 'sen', yazi: 'Hangi köy?' },
        { kim: 'dayi', yazi: 'Göğebakan. Bütün gün göğe bakıyor ama onu da bulanık görüyor.' },
      ],
      'gozluk-teslim': [
        { kim: 'halit', yazi: 'Kim o? Kırk yıl koyun saydım, şimdi karşımda bir kişi misin iki mi, bilemiyorum.' },
        { kim: 'sen', yazi: 'Bir kişiyim dede, Rıza\'nın yeğeniyim. Gözlüğünle mektubunu getirdim.' },
        { kim: 'halit', yazi: 'Ver bakayım… Hah! Birmişsin. Dur, şu mektubu okuyayım.' },
        { kim: 'sen', yazi: 'Ne yazmış torunun?' },
        { kim: 'halit', yazi: '"Dede, gözlüğünü tak" yazmış. Bunun için mi iki gün bekledim ben?' },
        { kim: 'halit', yazi: 'Songül de sana iki yüz lira bırakmış. "Domatesin hakkı" dedi, al.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true } },
        { kim: 'halit', yazi: 'Yolda yardım ettiğin biri aradı, "borcumu ona ver" dedi. Al, iki yüz lira.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: false } },
        { kim: 'sen', yazi: 'Gözün aydın dede.' },
        { kim: 'halit', yazi: 'Eline sağlık evlat. Yolun açık olsun, görerek söylüyorum.' },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Halit aradı, mektubu bana da okudu. Üç kere. İlk sözü tuttun yeğenim.' },
        { kim: 'sen', yazi: 'Dayı, defterde sekiz ilçe, sekiz söz daha var.' },
        { kim: 'dayi', yazi: 'Var. Hepsine "yarın" dedim. Sonra dizim "bugün" dedi.' },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacakmışsın. Halit duydu, "camını da silsin" dedi.', bayrakVarsa: { arabaSozu: 'bakarim' } },
        { kim: 'dayi', yazi: 'Hıdır söyledi, arabadan önce beni sormuşsun. Dizim duydu, sevindi.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun. Dizim duydu, sevindi.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Hangisinden başlayayım?' },
        { kim: 'dayi', yazi: 'Yakınındakinden. Söz tutulunca deftere imza attır. Hıdır kaplıcada, bir adım ötende.' },
      ],
    },
  },
};
