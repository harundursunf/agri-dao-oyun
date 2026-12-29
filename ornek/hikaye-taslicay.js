// Hikâye içeriği: Taşlıçay (ilçenin kişisi: Sülo). Biçim hikaye-motor.js'in başında, denetim: node araclar/hikaye-denetle.mjs taslicay
// Kişiler ve olaylar kurgudur. Yerler gerçek: Balık Gölü (balikgolu.js), Murat kıyısı mesire alanı (taslicay-kiyi.js), köyler (veri/taslicay/koyler.json).
// Sülo'nun huyu: her sayıyı büyütür. Balık üç görev boyunca uzar, göle yaklaştıkça kısalır (taslicay-3).
// Merak: balığı gerçekten gören var mı, Sülo neden gidip sormuyor?
// Yol: çarşıdan gölün güney kıyısına asfalttan 30 km (kuş uçuşu 20). Bu yüzden göle yalnız son görevde, iki molayla gidilir; ilk görevde balık yarı yoldadır.

import { KOY_YOLU } from './hikaye-onsoz.js';

export const HIKAYE = {
  ilce: 'taslicay',
  kisi: 'sulo',
  kisiler: {
    sulo: { ad: 'Sülo', is: 'Balıkçı', govde: 2, boya: ['#2f5d5a', '#37414d', null], renk: '#79c8e6', yer: { x: -128.1, z: -251.5, yon: 2.36 } }, // caddedeki lokantanın önü
    sinan: { ad: 'Sinan', is: 'Sülo\'nun kaynı', govde: 5, boya: ['#6b6f58', '#2e3440', null], renk: '#b7c79a', yer: { x: 3018.4, z: -4146.7, yon: 1.31 } }, // Aşağı Toklu
    gullu: { ad: 'Güllü Teyze', is: 'Semaverin sahibi', govde: 6, boya: ['#7d3f5e', '#3a3540', '#f1e3ea'], renk: '#eba3c4', yer: { x: 65.3, z: 4306.9, yon: -1.83 } }, // Yardımcılar
    dervis: { ad: 'Derviş Emmi', is: 'Göl başında oturur', govde: 1, boya: ['#6e6a62', '#45403a', null], renk: '#d9cfa6', yer: { x: 16415, z: -11302, yon: 0.26 } }, // Sülo'nun durduğu yerden 60 m ötede: konuşulan duyulmaz
  },
  yerler: {
    lokanta: { x: -125.4, z: -254.4, ad: 'Lokantanın önü', r: 14 },
    'lokanta-sinan': { x: -126.6, z: -249.8, yon: 2.36 },
    bakkal: { x: -46.1, z: -182.4, ad: 'Bakkal', r: 13 },
    'asagi-toklu': { x: 3021.3, z: -4145.9, ad: 'Aşağı Toklu', r: 15 },
    yardimcilar: { koy: 'Yardımcılar' },
    mesire: { x: -430.5, z: 1042.8, ad: 'Murat kıyısı mesire alanı', r: 14 }, // kavaklığın duvarındaki açıklığın önü (taslicay-kiyi.js DUVAR)
    'sofra-sulo': { x: -427, z: 1027, yon: -0.2, ad: 'Sofra' },
    'sofra-gullu': { x: -422, z: 1031, yon: -1.2 },
    semaver: { x: -424, z: 1029, ad: 'Semaver', r: 8 },
    'toklu-yolu': { x: 2627, z: -4105, ad: 'Göl yolu', r: 30 },
    'mola-1': { x: 4458.2, z: -7463.8, ad: 'Yol kenarı', r: 16 },
    'mola-1-inis': { x: 4455.8, z: -7466.3, yon: 0.79 },
    'yari-yol': { x: 8613, z: -10178, ad: 'Göl yolu', r: 30 },
    'mola-2': { x: 11575.4, z: -13558.2, ad: 'Yol kenarı', r: 16 },
    'mola-2-inis': { x: 11572.3, z: -13556.5, yon: 2.09 },
    gol: { x: 16481, z: -11319.7, ad: 'Balık Gölü', r: 14 }, // güney kıyısı (balikgolu.js BALIK_DURAK'ın yanındaki yol)
    'gol-sulo': { x: 16473, z: -11327, yon: 0.52 },
  },

  gorevler: [
    {
      id: 'taslicay-1', ad: 'Buz erimeden', veren: 'sulo', ozet: 'Gölden inen balık Aşağı Toklu\'da kaldı. Buz erimeden çarşıya yetiştir.', odul: 900,
      adimlar: [
        { tur: 'konus', kisi: 'sulo', konusma: 'buz' },
        { tur: 'yukle', yer: 'bakkal', yuk: { tur: 'buz', adet: 2, ad: 'iki kalıp buz' }, eylem: 'İki kalıp buz al', sn: 3, bayrakVarsa: { taslicayBuz: 'iki' }, yazi: 'Bakkaldan buz al' },
        { tur: 'yukle', yer: 'bakkal', yuk: { tur: 'buz', adet: 3, ad: 'üç kalıp buz' }, eylem: 'Üç kalıp buz al', sn: 4, bayrakVarsa: { taslicayBuz: 'uc' }, yazi: 'Bakkaldan buz al' },
        { tur: 'git', yer: 'asagi-toklu', dur: true, kip: 'arac', sure: 'oto', yazi: 'Buzu yetiştir: Aşağı Toklu', sohbet: [{ kim: 'sen', yazi: 'Buz arka koltukta. Kaloriferi açmasam iyi olur.' }] },
        { tur: 'konus', kisi: 'sinan', konusma: 'on-iki' },
        { tur: 'yukle', yer: 'asagi-toklu', yuk: { tur: 'balik', adet: 3, ad: 'balık kasaları' }, eylem: 'Balık kasalarını yükle', sn: 5, depo: true, bitince: { soz: { kim: 'sinan', yazi: 'Motordaki benzini sana koydum. Motor içmiyor artık.' } } },
        { tur: 'yolcu', kisi: 'sinan' },
        {
          tur: 'indir', kisi: 'sinan', yer: 'lokanta', inis: 'lokanta-sinan', sure: 'oto', yazi: 'Buz erimeden çarşıya, lokantaya yetiş',
          sohbet: [
            { kim: 'sen', yazi: 'Sen hiç büyük balık tuttun mu Sinan?' },
            { kim: 'sinan', yazi: 'Tuttum.' },
            { kim: 'sen', yazi: 'Ne kadardı?' },
            { kim: 'sinan', yazi: 'İki karış.' },
            { kim: 'sen', yazi: 'Sülo görse iki metre derdi.' },
            { kim: 'sinan', yazi: 'Gördü. Üç dedi.' },
          ],
        },
        { tur: 'bosalt', yer: 'lokanta', eylem: 'Balığı lokantaya ver', sn: 4 },
        { tur: 'konus', kisi: 'sulo', konusma: 'soguk' },
      ],
    },
    {
      id: 'taslicay-2', ad: 'Semaver', veren: 'sulo', ozet: 'Murat kıyısındaki sofraya semaver getir, odun topla, çayı demle.', odul: 800,
      sart: { bitti: ['taslicay-1'] },
      adimlar: [
        { tur: 'konus', kisi: 'sulo', konusma: 'sofra' },
        { tur: 'konus', kisi: 'gullu', konusma: 'semaver', yazi: 'Yardımcılar\'a git, Güllü Teyze ile konuş', kisiler: { sulo: 'sofra-sulo' } },
        { tur: 'yukle', yer: 'yardimcilar', yuk: { tur: 'semaver', adet: 1, ad: 'semaver' }, eylem: 'Semaveri yükle', sn: 4, yazi: 'Önce semaveri yükle' },
        {
          tur: 'yolcu', kisi: 'gullu', yer: 'mesire', inis: 'sofra-gullu', yazi: 'Semaveri ve Güllü Teyze\'yi kıyıya götür',
          sohbet: [
            { kim: 'gullu', yazi: 'Çukurda yavaşla. Kendim için demiyorum.' },
            { kim: 'sen', yazi: 'Semaver için mi?' },
            { kim: 'gullu', yazi: 'Elbette. Ben eğilir doğrulurum, o eğildi mi öyle kalır.' },
            { kim: 'sen', yazi: 'Kemerini taktım teyze.' },
            { kim: 'gullu', yazi: 'Gördüm. Biraz gevşet, nefes alsın.' },
          ],
        },
        { tur: 'bosalt', yer: 'mesire', eylem: 'Semaveri indir', sn: 4, bitince: { soz: { kim: 'sulo', yazi: 'Odun mu? Toplayacaktım ama belim tutuldu. Kavakların altı kuru dal dolu.' } } },
        {
          tur: 'topla', ad: 'kuru dal', nesne: 'dal', eylem: 'Kuru dalı al', yazi: 'Kavakların altından kuru dal topla',
          yerler: [
            { x: -430, z: 1012 }, { x: -437, z: 1012 },
            { x: -448, z: 1006, soz: { kim: 'gullu', yazi: 'Yaş dal getirme, tüter!' } },
            { x: -458, z: 998, soz: { kim: 'sulo', yazi: 'Oralarda kocaman bir kütük olacaktı! Dal da olabilir.' } },
            { x: -468, z: 987 },
          ],
          bitince: { soz: { kim: 'sulo', yazi: 'Belim olmasa iki katını toplardım. Üç katını.' } },
        },
        { tur: 'islem', yer: 'semaver', kip: 'yaya', eylem: 'Semaveri yak', surerken: 'Üfle, köz tutuyor', sn: 8, yazi: 'Dalları götür, semaveri yak', bitince: { soz: { kim: 'gullu', yazi: 'Üflemeyi biliyorsun. Gurbette unutmamışsın.' } } },
        { tur: 'bekle', yer: 'semaver', kip: 'yaya', sn: 10, yazi: 'Çay demleniyor, sofrada bekle', bitince: { soz: { kim: 'gullu', yazi: 'Oldu bu çay. Kapağa dokunma Sülo, seni görüyorum.' } } },
        { tur: 'konus', kisi: 'gullu', konusma: 'cay' },
      ],
    },
    {
      id: 'taslicay-3', ad: 'Balığın gerçek boyu', veren: 'sulo', ozet: 'Yirmi yıllık balığın tek tanığı Balık Gölü\'nün başında. Sülo\'yla git, sor.', odul: 1500, imza: true,
      sart: { bitti: ['taslicay-2'] },
      adimlar: [
        { tur: 'konus', kisi: 'sulo', konusma: 'sahit' },
        { tur: 'yolcu', kisi: 'sulo' },
        {
          tur: 'git', yer: 'toklu-yolu', kip: 'arac', yazi: 'Göl yoluna çık',
          sohbet: [
            { kim: 'sulo', yazi: 'Sana doğrusunu söyleyeyim: kolum kadardı.' },
            { kim: 'sen', yazi: 'Herkese öyle diyorsun zaten.' },
            { kim: 'sulo', yazi: 'Kolum dediysem, omuzdan. Parmaklar da açık.' },
            { kim: 'sen', yazi: 'Büyükmüş.' },
            { kim: 'sulo', yazi: 'Dur, daha kuyruğuna gelmedim.' },
          ],
        },
        {
          tur: 'indir', kisi: 'sulo', yer: 'mola-1', inis: 'mola-1-inis', yazi: 'İleride kenarda dur, Sülo balığı gösterecek',
          sohbet: [
            { kim: 'sulo', yazi: 'Başı bu camdaydı, kuyruğu öbür camda.' },
            { kim: 'sen', yazi: 'Bu arabanın mı?' },
            { kim: 'sulo', yazi: 'Kamyonun. Dur şurada, kollarım içeri sığmıyor, inip göstereceğim.' },
          ],
        },
        { tur: 'konus', kisi: 'sulo', konusma: 'kol', depo: true }, // 12. km: Sülo'nun birinci bidonu
        { tur: 'yolcu', kisi: 'sulo' },
        {
          tur: 'git', yer: 'yari-yol', kip: 'arac', yazi: 'Göl yolundan devam et',
          sohbet: [
            { kim: 'sulo', yazi: 'Derviş Emmi\'nin gözleri iyi görür mü dersin?' },
            { kim: 'sen', yazi: 'Bugün değil, o gün görmüş olması lazım.' },
            { kim: 'sulo', yazi: 'O gün güneş vardı. Güneşte balık küçük görünür.' },
            { kim: 'sen', yazi: 'Hiç duymadım.' },
            { kim: 'sulo', yazi: 'Ben de yeni buldum.' },
          ],
        },
        {
          tur: 'indir', kisi: 'sulo', yer: 'mola-2', inis: 'mola-2-inis', yazi: 'Sülo soluklanacak, ileride kenarda dur',
          sohbet: [
            { kim: 'sulo', yazi: 'Kamyon dedim ya, kamyonet de olur.' },
            { kim: 'sen', yazi: 'Küçülüyor bu balık.' },
            { kim: 'sulo', yazi: 'Küçülmüyor. Yaklaştıkça öyle görünüyor.' },
            { kim: 'sulo', yazi: 'Kenarda bir dur kardeşim, soluk alayım.' },
          ],
        },
        { tur: 'konus', kisi: 'sulo', konusma: 'soluk', depo: true }, // 24. km: ikinci bidon
        {
          tur: 'yolcu', kisi: 'sulo', yer: 'gol', inis: 'gol-sulo', yazi: 'Sülo\'yu Balık Gölü\'ne götür',
          sohbet: [
            { kim: 'sulo', yazi: 'Kol diyelim, kapatalım.' },
            { kim: 'sen', yazi: 'Omuzdan mı?' },
            { kim: 'sulo', yazi: 'Dirsekten.' },
          ],
          bitince: { soz: { kim: 'sulo', yazi: 'Derviş Emmi şurada. Sen sor, ben burada durayım. Duymayayım.' } },
        },
        { tur: 'konus', kisi: 'dervis', konusma: 'dervis' },
        { tur: 'konus', kisi: 'sulo', konusma: 'imza', depo: true, yazi: 'Sülo\'ya dön, cevabı söyle', bitince: { soz: { kim: 'sulo', yazi: 'Son bidon da depoda. Ben bu akşam Derviş Emmi\'deyim, yolun açık olsun.' } } },
      ],
    },
  ],

  konusmalar: {
    buz: [
      { kim: 'sulo', yazi: 'Kardeşim, tam vaktinde! Gölden balık iniyor, on iki tane. Yirmi de olabilir.' },
      { kim: 'sen', yazi: 'Hani, nerede?' },
      { kim: 'sulo', yazi: 'Kaynım Sinan getiriyordu, motoru Aşağı Toklu\'da bozulmuş. Buz eriyor, balık bekliyor.' },
      { kim: 'sulo', yazi: 'Rıza\'yla sözümüz var, bu balık çarşıya bozulmadan inecek. Bakkaldan buz al, yetiş!' },
      { sec: [{ yazi: 'İki kalıp buz yeter.', bayrak: { taslicayBuz: 'iki' }, git: 'a' }, { yazi: 'Üç kalıp alayım, ne olur ne olmaz.', bayrak: { taslicayBuz: 'uc' }, git: 'b' }] },
      { etiket: 'a', kim: 'sulo', yazi: 'Yeter! Rıza tek kalıpla indirirdi. Yarım kalıpla indirdiği de oldu.', git: 'son' },
      { etiket: 'b', kim: 'sulo', yazi: 'Al, üç al! Ben soranlara beş derim.' },
    ],
    'on-iki': [
      { kim: 'sinan', yazi: 'Buz?' },
      { kim: 'sen', yazi: 'Geldi. Sülo "balık yirmi tane" dedi.' },
      { kim: 'sinan', yazi: 'On iki.' },
      { kim: 'sen', yazi: 'Her biri de kolu kadarmış.' },
      { kim: 'sinan', yazi: 'Bir karış.' },
      { kim: 'sinan', yazi: 'İki kalıp. Oyalanmayalım.', bayrakVarsa: { taslicayBuz: 'iki' } },
      { kim: 'sinan', yazi: 'Üç kalıp. Güzel.', bayrakVarsa: { taslicayBuz: 'uc' } },
    ],
    soguk: [
      { kim: 'sulo', yazi: 'Geldi! Balık buz gibi! Rıza\'yı arayacağım, sözün biri tamam diyeceğim.' },
      { kim: 'sinan', yazi: 'Buzun sonu serçe parmak kadar kaldı.', bayrakVarsa: { taslicayBuz: 'iki' } },
      { kim: 'sulo', yazi: 'Ne parmağı? Kol gibi buz duruyor orada!', bayrakVarsa: { taslicayBuz: 'iki' } },
      { kim: 'sinan', yazi: 'Bir kalıp arttı.', bayrakVarsa: { taslicayBuz: 'uc' } },
      { kim: 'sulo', yazi: 'Lokantacı ayranları üstüne dizdi bile. Bugün herkese soğuk ayran!', bayrakVarsa: { taslicayBuz: 'uc' } },
      { kim: 'sen', yazi: 'Müşteriler balığı sordu mu?' },
      { kim: 'sulo', yazi: 'Sordu. Her biri kolum kadar dedim.' },
      { kim: 'sinan', yazi: 'Bir karış.' },
      { kim: 'sulo', yazi: 'Sinan, sen balığı tut, lafı bana bırak.' },
    ],
    sofra: [
      { kim: 'sulo', yazi: 'Kardeşim, Murat kıyısında sofra kuruyorum. Üç kişiyiz. Otuz da olabiliriz.' },
      { kim: 'sen', yazi: 'Bana ne düşüyor?' },
      { kim: 'sulo', yazi: 'Semaver. Yardımcılar\'da Güllü Teyze\'de var. Kimseye vermez ama sana verir.' },
      { kim: 'sen', yazi: 'Neden bana?' },
      { kim: 'sulo', yazi: 'Seni daha tanımıyor da ondan. Odunu ben toplarım, sen hiç düşünme.' },
    ],
    semaver: [
      { kim: 'gullu', yazi: 'Semaver mi? O bana anamdan kaldı. Bu kapıdan yalnız çıkmaz.' },
      { kim: 'sen', yazi: 'Sülo sofra kuruyor Güllü Teyze, o istedi.' },
      { kim: 'gullu', yazi: 'Sülo geçen yaz demliğimi aldı, kapağını getirdi. Demlik hâlâ yolda.' },
      { sec: [{ yazi: 'Gözüm gibi bakarım, geri getiririm.', bayrak: { taslicaySemaver: 'soz' }, git: 'a' }, { yazi: 'Öyleyse sen de gel, başında dur.', bayrak: { taslicaySemaver: 'gel' }, git: 'b' }] },
      { etiket: 'a', kim: 'gullu', yazi: 'Sülo da aynen böyle demişti. Olmaz, semaver nereye ben oraya.', git: 'c' },
      { etiket: 'b', kim: 'gullu', yazi: 'Hah, aklı başında biri. Şalımı zaten almıştım.' },
      { etiket: 'c', kim: 'gullu', yazi: 'Önce semaveri yükle, sonra beni. Sırayı şaşırma.' },
    ],
    cay: [
      { kim: 'gullu', yazi: 'İlk bardak odunu toplayana, ikincisi semaveri taşıyana. İkisi de senmişsin, iç.' },
      { kim: 'sulo', yazi: 'Çay güzel de, benim o balık olsa bu sofraya sığmazdı.' },
      { kim: 'gullu', yazi: 'Başladı yine. O balığı senden başka gören yok.' },
      { kim: 'sulo', yazi: 'Var! Derviş Emmi gördü. Gölün başında oturur, şahidim odur.' },
      { kim: 'gullu', yazi: 'Bak bu söz verdi, semaver sapasağlam. Senin balığın kılçığı bile yok.', bayrakVarsa: { taslicaySemaver: 'soz' } },
      { kim: 'gullu', yazi: 'Ben gözümün gördüğüne inanırım. Semaverin başında durdum, kapağı yerinde.', bayrakVarsa: { taslicaySemaver: 'gel' } },
      { kim: 'sen', yazi: 'Ben gider sorarım Derviş Emmi\'ye.' },
      { kim: 'sulo', yazi: 'Sorarsın tabii. Acelesi yok. Hiç yok.' },
    ],
    sahit: [
      { kim: 'sulo', yazi: 'Kardeşim, Güllü Teyze bütün çarşıya söylemiş. "Sülo\'nun balığı masal" diyormuş.' },
      { kim: 'sen', yazi: 'Şahidin var ya, Derviş Emmi.' },
      { kim: 'sulo', yazi: 'Var. Yirmi yıldır gidip soramadım.' },
      { kim: 'sen', yazi: 'Neden?' },
      { kim: 'sulo', yazi: 'Ya "küçüktü" derse?' },
      { kim: 'sen', yazi: 'Beraber gideriz. Ben sorarım.' },
      { kim: 'sulo', yazi: 'Yol uzun. Bagaja üç bidon benzin attım. Bu sefer gerçekten üç.' },
    ],
    kol: [
      { kim: 'sulo', yazi: 'Bak! Bu bir kolum, bu da öbür kolum. İşte bu kadar!' },
      { kim: 'sen', yazi: 'Az önce kamyon kadardı.' },
      { kim: 'sulo', yazi: 'Kollarım yetmiyor kardeşim. Gerisini sen ekle.' },
      { kim: 'sen', yazi: 'Ekledim.' },
      { kim: 'sulo', yazi: 'Çok ekledin. Neyse, kalsın.' },
      { kim: 'sulo', yazi: 'Birinci bidonu depoya boşalttım. Hadi, göl bizi bekler.' },
    ],
    soluk: [
      { kim: 'sulo', yazi: 'İkinci bidon da depoda. Kardeşim, sana bir şey diyeceğim, gülme.' },
      { kim: 'sen', yazi: 'Gülmem.' },
      { kim: 'sulo', yazi: 'Ben bu balığı o kadar çok anlattım ki, aslı hangisiydi unuttum. Ya masalsa?' },
      { kim: 'sen', yazi: 'Dönelim mi?' },
      { kim: 'sulo', yazi: 'Yok. Kaç karışsa o kadar karış. Sür.' },
    ],
    dervis: [
      { kim: 'dervis', yazi: 'Hoş geldin evlat. Şu kıyıda kollarını açıp kapatan Sülo değil mi?' },
      { kim: 'sen', yazi: 'O. Yirmi yıl önceki balığı soracaktım sana.' },
      { kim: 'dervis', yazi: 'Gördüm o balığı. Kovaya sığmadı, kuyruğu dışarıda kaldı.' },
      { kim: 'sen', yazi: 'O kadar büyük müydü?' },
      { kim: 'dervis', yazi: 'Kova küçüktü.' },
      { kim: 'sen', yazi: 'Yani ne kadardı?' },
      { kim: 'dervis', yazi: 'Kolu kadar. Para verdiler, satmadı. "Arkadaşlarıma götüreceğim" dedi.' },
      { kim: 'dervis', yazi: 'Bir koştu ki evlat… Ben balığı değil, o koşuyu unutmam.' },
    ],
    imza: [
      { kim: 'sulo', yazi: 'Ne dedi? Dur, söyleme. Yok, söyle. Ne dedi?' },
      { sec: [{ yazi: 'Kolun kadarmış.', bayrak: { taslicayBalik: 'kol' }, git: 'a' }, { yazi: 'Anlattığın kadarmış.', bayrak: { taslicayBalik: 'anlattigin' }, git: 'b' }] },
      { etiket: 'a', kim: 'sulo', yazi: 'Kolum kadar… İlk gün ben de öyle demiştim! Sonra balık biraz büyüdü.', git: 'c' },
      { etiket: 'b', kim: 'sulo', yazi: 'Hangi anlattığım? Neyse, hangisiyse o! Derviş Emmi dediyse doğrudur.' },
      { etiket: 'c', kim: 'sen', yazi: 'Bir de "satmadı, arkadaşlarına götürdü" dedi.' },
      { kim: 'sulo', yazi: 'Götürdüm ya. Yirmi yıl önce Apo\'nun çay ocağında masaya koydum, sığmadı.' },
      { kim: 'sen', yazi: 'Masa ne kadardı?' },
      { kim: 'sulo', yazi: 'Küçüktü. Ver şu defteri.' },
      { kim: 'sulo', yazi: 'İmzanın yanına balığı da çizdim. Kolum kadar, bir parmak fazlası yok.', bayrakVarsa: { taslicayBalik: 'kol' } },
      { kim: 'sulo', yazi: 'İmzanın yanına balığı da çizdim. Kuyruğu öbür sayfaya taştı, kusura bakma.', bayrakVarsa: { taslicayBalik: 'anlattigin' } },
    ],
  },

  // ───── önsöz: ilk üç görev. Yerler hikaye-onsoz.js YER.taslicay ile aynı (denetlenmiş)
  onsoz: {
    kisiler: {
      sulo: { ad: 'Sülo', is: 'Balıkçı', govde: 2, boya: ['#2f5d5a', '#37414d', null], renk: '#79c8e6', yer: { x: 5.2, z: -105.2, yon: 2.09 } }, // cadde, arabanın yanı
      dilan: { ad: 'Dilan', is: 'Veteriner', govde: 7, boya: ['#4f7f72', '#30363f', null], renk: '#9fdcc0', yer: { x: -5.3, z: -258.7, yon: -2.36 } },
      cemal: { ad: 'Arıcı Veysel', is: 'Eldiveninin tekini bekliyor', govde: 4, boya: ['#b08a3e', '#443f38', null], renk: '#f0cd6a', yer: { x: -3667.2, z: -1917.1, yon: 1.05 } },
    },
    yerler: {
      durak: { x: -303, z: -467, ad: 'Stat Durağı', r: 15 },
      'durak-kaldirim': { x: -300.2, z: -469.8, yon: -0.79 },
      kalan: { x: -10.8, z: -260.6, ad: 'Yolda kalan araba', r: 16 },
      'dilan-araba': { x: -8.76, z: -257.45, yon: 2.14, ad: 'Dilan\'ın arabası' },
      terzi: { x: 39.4, z: -149.5, ad: 'Terzi', r: 14 },
      gecitveren: { x: -3664.2, z: -1915.4, ad: 'Geçitveren köyü', r: 18 },
    },
    gorevler: [
      {
        id: 'onsoz-1', ad: 'Elli solucan', veren: 'sulo', ozet: 'Arabayı Sülo\'dan teslim al. Yem kutusu devrilmiş, solucanlarını topla, onu durağa bırak.', odul: 120,
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'konus', kisi: 'sulo', konusma: 'tanis', yazi: 'Arabanın yanındaki Sülo ile konuş' },
          {
            tur: 'topla', ad: 'solucan', nesne: 'solucan', eylem: 'Solucanı al', yazi: 'Kaçan solucanları topla',
            yerler: [
              { x: 9.1, z: -97 }, { x: 13.2, z: -91.4, soz: { kim: 'sulo', yazi: 'Dikkat et, en hızlısı odur. Bir keresinde dereyi geçti.' } }, { x: 3.7, z: -90.8 },
              { x: -2.6, z: -112.3, soz: { kim: 'sulo', yazi: 'Onu nazik tut, o benim en eski çalışanım.' } }, { x: -8.4, z: -119 },
            ],
            bitince: { soz: { kim: 'sulo', yazi: 'Elli! Eksiksiz. Rıza olsa kırk dokuzda bırakırdı.' } },
          },
          {
            tur: 'yolcu', kisi: 'sulo', yer: 'durak', inis: 'durak-kaldirim', yazi: 'Sülo\'yu stat durağına bırak',
            sohbet: [
              { kim: 'sen', yazi: 'Ben beş solucan topladım Sülo.' },
              { kim: 'sulo', yazi: 'Küçükleri saymıyorsun kardeşim. Kapağı da kapattım, herhâlde.' },
              { kim: 'sen', yazi: 'Herhâlde mi?' },
              { kim: 'sulo', yazi: 'Telaşlanma, yavaş hayvanlar. Bir de balık tutmuştum, bak bu kadar! Yok, sen yola bak.' },
              { kim: 'sen', yazi: 'Ne kadardı?' },
              { kim: 'sulo', yazi: 'İnince gösteririm. Kollarım arabaya sığmıyor.' },
            ],
            bitince: { soz: { kim: 'sulo', yazi: 'Gördün mü kollarımı? İşte o kadar! Defter torpidoda, kaybetme kardeşim.' } },
          },
        ],
      },
      {
        id: 'onsoz-2', ad: 'Bir bidon benzin', veren: 'sulo', ozet: 'Veteriner Dilan\'ın benzini bitmiş, köyde bir inek doğuruyor. Depondan bir bidon ver.', odul: 200,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true }, odul: 0, neden: 'Para almadın. Dilan bunu unutmaz.' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'yolda-kalan', bozukAraba: { x: -8.76, z: -257.45, yon: 2.14, arac: 'hatchback' } },
          { tur: 'git', yer: 'kalan', dur: true, kip: 'arac', yazi: 'Yolda kalan veteriner Dilan\'a git' },
          { tur: 'konus', kisi: 'dilan', konusma: 'benzin' },
          { tur: 'yukle', yer: 'kalan', yuk: { tur: 'bidon', adet: 1, ad: 'bir bidon benzin' }, eylem: 'Depodan bidona pompala', sn: 6, yazi: 'Kendi depondan bir bidon benzin çek' },
          { tur: 'islem', yer: 'dilan-araba', kip: 'yaya', eylem: 'Benzini Dilan\'ın deposuna dök', surerken: 'Lıkır lıkır, Dilan marşa hazır', sn: 6, esya: [{ tur: 'bidon', x: -8.9, z: -255.5, yon: 0.9 }] },
          { tur: 'konus', kisi: 'dilan', konusma: 'borc', esya: null },
        ],
      },
      {
        id: 'onsoz-3', ad: 'Eldivenin öbür teki', veren: 'sulo', ozet: 'Arıcı Veysel\'in eldivenini terziden al, bal beklerken Geçitveren\'e yetiştir.', odul: 450,
        odulSec: [{ bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true }, odul: 650, neden: 'Dilan borcunu ödedi: +200 ₺' }, { bayrakVarsa: { hocaYoldas: true }, odul: 650, neden: 'Yolda yaptığın iyilik geri döndü: +200 ₺' }],
        arac: 'sedan', aracYazi: 'Dayının arabasına geç',
        adimlar: [
          { tur: 'telefon', kisi: 'dayi', konusma: 'eldiven', bozukAraba: { x: -8.76, z: -257.45, yon: 2.14, arac: 'hatchback' } },
          { tur: 'yukle', yer: 'terzi', yuk: { tur: 'koli', adet: 1, ad: 'arıcı eldiveni' }, eylem: 'Eldiveni al', sn: 2, yazi: 'Terziden arıcı eldivenini al' },
          { tur: 'git', yer: 'gecitveren', dur: true, kip: 'arac', sure: 'oto', bolluk: 1.1, yazi: 'Eldiveni yetiştir: Geçitveren köyü', bozukAraba: null, sohbet: [{ kim: 'sen', yazi: 'Buzağının adı Bidon. Bunu gurbette anlatsam kimse inanmaz.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true } }, { ara: 35, kim: 'sen', yazi: 'Yarım saat önce işim yoktu. Şimdi arıcıya eldiven götürüyorum.', bayrakVarsa: { hocaYoldas: false } }, ...KOY_YOLU] },
          { tur: 'konus', kisi: 'cemal', konusma: 'eldiven-teslim' },
          { tur: 'telefon', kisi: 'dayi', konusma: 'sekiz-soz' },
        ],
      },
    ],
    konusmalar: {
      tanis: [
        { kim: 'sulo', yazi: 'Hoş geldin kardeşim! Bu arabanın başında üç saattir bekliyorum. Üç gün de olabilir.' },
        { kim: 'sulo', yazi: 'Rıza dizinden ameliyat oldu, artık süremiyor. Anahtarı sana bıraktı.' },
        { sec: [{ yazi: 'Arabaya gözüm gibi bakarım.', bayrak: { arabaSozu: 'bakarim' }, git: 'a' }, { yazi: 'Dayım iyi mi, sen onu söyle.', bayrak: { arabaSozu: 'dayim' }, git: 'b' }] },
        { etiket: 'a', kim: 'sulo', yazi: 'Bak tabii! Rıza bu arabayla dünyayı iki kere dolaşmıştır. Hep aynı yolda.', git: 'c' },
        { etiket: 'b', kim: 'sulo', yazi: 'Turp gibi! Hastanede yatarken doktora yol tarif etmiş, adam eve erken varmış.' },
        { etiket: 'c', kim: 'sen', yazi: 'Torpidodaki defter neyin nesi?' },
        { kim: 'sulo', yazi: 'Rıza\'nın söz defteri. Bana verdiği söz de içinde, bir balık işi. Uzun hikâye.' },
        { kim: 'sulo', yazi: 'Beni stat durağına götür. Ama dur, yem kutum devrildi, elli solucan kaçtı!' },
      ],
      'yolda-kalan': [
        { kim: 'dayi', yazi: 'Yeğenim, ben dayın. Sülo sana balığı anlattı mı?', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Yeğenim, ben Rıza Dayın. Arabaya bindin mi, ısındınız mı birbirinize?', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Yarısını anlattı dayı.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'sen', yazi: 'Bindim dayı. Sesin iyi geliyor.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Öbür yarısı yirmi yıldır bitmedi. Dinle, veteriner Dilan yolda kalmış, benzini bitmiş.', bayrakVarsa: { onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Ses iyi, diz kötü. Dinle, veteriner Dilan yolda kalmış, benzini bitmiş.', bayrakVarsa: { onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Köyde bir inek doğuruyor, onu bekliyorlar. Bidonla el pompası bagajda, bizim depodan paylaş.' },
      ],
      benzin: [
        { kim: 'dilan', yazi: 'Geldiniz! Telefonda herkese "sakin olun" diyorum, en telaşlısı benim.' },
        { kim: 'sen', yazi: 'Rıza Dayım yolladı. Bizim depodan bir bidon çekelim.' },
        { kim: 'dilan', yazi: 'Gösterge hep yarım depo diyordu, ona inandım. Siz dökün, ben marşa basayım.' },
      ],
      borc: [
        { kim: 'dilan', yazi: 'Çalıştı! Köyden durmadan arıyorlar, uçuyorum. Borcum ne kadar?' },
        { sec: [{ yazi: 'İki yüz lira verseniz yeter.', bayrak: { hocaPara: true }, git: 'para' }, { yazi: 'Para istemem, buzağıya hediyem olsun.', bayrak: { hocaYoldas: true }, git: 'yoldas' }] },
        { etiket: 'para', kim: 'dilan', yazi: 'Buyurun, helal olsun. İnek sahibi de size bir çay borçlu.', git: 'son' },
        { etiket: 'yoldas', kim: 'dilan', yazi: 'O zaman adını sizin için koyarım. Borcumu da unutmam.' },
      ],
      eldiven: [
        { kim: 'dayi', yazi: 'Dilan aradı yeğenim. Buzağı sağlam, anası sağlam.', bayrakVarsa: { onsoz2Burada: true } },
        { kim: 'dayi', yazi: 'Duydum, yolda birine el uzatmışsın. Eline sağlık yeğenim.', bayrakVarsa: { onsoz2Burada: false } },
        { kim: 'dayi', yazi: 'Adını da Bidon koymuşlar. Senin yüzünden.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true } },
        { kim: 'sen', yazi: 'Sevindim dayı. Sırada ne var?' },
        { kim: 'dayi', yazi: 'Geçitveren\'de Arıcı Veysel var. Eldiveninin sol teki yırtılmıştı, terzi dikti, hazır.' },
        { kim: 'sen', yazi: 'Bir eldiven bekleyemez mi?' },
        { kim: 'dayi', yazi: 'Eldiven bekler, bal beklemez. Çok gecikirsen çıplak elle girer, öbür eli de şişer.' },
      ],
      'eldiven-teslim': [
        { kim: 'cemal', yazi: 'Elimi uzatamıyorum, kusura bakma. Davul gibi oldu.' },
        { kim: 'sen', yazi: 'Eldivenin geldi Veysel Amca. Hangi arı yaptı bunu?' },
        { kim: 'cemal', yazi: 'Beşinci kovanın huysuzu. Tanırım onu, sabahları tersinden kalkar.' },
        { kim: 'sen', yazi: 'Küs müsünüz şimdi?' },
        { kim: 'cemal', yazi: 'Akşama barışırız. Ben onun balını yiyorum, o benim elimi.' },
        { kim: 'cemal', yazi: 'Dilan Hanım geçerken iki yüz lira bıraktı. "Benzinin parası" dedi, al.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: true } },
        { kim: 'cemal', yazi: 'Yolda yardım ettiğin biri aradı, "borcumu ona ver" dedi. Al, iki yüz lira.', bayrakVarsa: { hocaYoldas: true, onsoz2Burada: false } },
        { kim: 'sen', yazi: 'Geçmiş olsun Veysel Amca.' },
        { kim: 'cemal', yazi: 'Eline sağlık evlat. Arabayı yavaş çalıştır, kovanlar uyuyor.' },
      ],
      'sekiz-soz': [
        { kim: 'dayi', yazi: 'Veysel aradı, eldiven tam oturmuş. İlk sözü tuttun yeğenim.' },
        { kim: 'sen', yazi: 'Dayı, defterde sekiz ilçe, sekiz söz daha var.' },
        { kim: 'dayi', yazi: 'Var ya. Kırk yılda bir o sekizine yetişemedim. Artık sen yetişirsin.' },
        { kim: 'dayi', yazi: 'Sülo dedi, arabaya gözün gibi bakacakmışsın. Sülo dediyse yarısını say, o da yeter.', bayrakVarsa: { arabaSozu: 'bakarim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Arabaya gözün gibi bakacakmışsın, duydum. Sözlere de öyle bak.', bayrakVarsa: { arabaSozu: 'bakarim', onsoz1Burada: false } },
        { kim: 'dayi', yazi: 'Sülo dedi, arabadan önce beni on kere sormuşsun. Bir kere de olsa sevindim.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: true } },
        { kim: 'dayi', yazi: 'Arabadan önce beni sormuşsun, duydum. Sözleri de öyle sor, gönülden.', bayrakVarsa: { arabaSozu: 'dayim', onsoz1Burada: false } },
        { kim: 'sen', yazi: 'Nereden başlayayım?' },
        { kim: 'dayi', yazi: 'Yakınından. Söz tutulunca deftere imza attır. Sülo çarşıda, balığı yolda, git bir bak.' },
      ],
    },
  },
};
