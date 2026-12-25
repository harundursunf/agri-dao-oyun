// Bütün adım türlerini en az bir kez kullanan ÖRNEK ve DENEME içeriği (oyunda açılmaz, metinleri yer tutucudur). İçerik yazarken biçim buradan kopyalanabilir.
//   HIKAYE_EK=1 node araclar/hikaye-denetle.mjs hamur      HIKAYE_EK=1 node araclar/hikaye-oyna.mjs hamur -v
import { YER } from '../ornek/hikaye-onsoz.js';

export const ornekIcerik = (ilce) => {
  const Y = YER[ilce], yol = (p, ad, r) => ({ x: p.x, z: p.z, ad, r }), kenar = (p, ad) => ({ x: p.x, z: p.z, ad, kenar: true });
  return {
    ilce, kisi: 'usta',
    kisiler: {
      usta: { ad: 'Örnek Usta', is: 'Deneme', govde: 4, boya: ['#5f6b4a', '#4a4036', null], renk: '#8fd0c4', yer: Y.inisKisi },
      teyze: { ad: 'Örnek Teyze', is: 'Deneme', govde: 6, boya: ['#7a2f3a', '#40343a', '#e8dfcf'], renk: '#e2a24a', yer: Y.kalanKisi },
    },
    yerler: { depo: yol(Y.eczane, 'Örnek depo', 14), durak: yol(Y.inis, 'Örnek durak', 15), kose: yol(Y.kalan, 'Örnek köşe', 16), koy: { koy: Y.koy.ad }, 'koy-kisi': Y.koyKisi, 'depo-kisi': kenar(Y.eczane, 'Depo önü') },
    konusmalar: {
      selam: [
        { kim: 'usta', yazi: 'Hoş geldin. Köye un gidecek, yolda da Örnek Teyze\'yi alacaksın.' },
        { sec: [{ yazi: 'Önce unu yükleyelim.', bayrak: { [`${ilce}Ornek`]: 'un' }, git: 'a' }, { yazi: 'Önce teyzeye uğrarım.', bayrak: { [`${ilce}Ornek`]: 'teyze' }, git: 'b' }] },
        { etiket: 'a', kim: 'usta', yazi: 'Depo hemen aşağıda, yanaş yeter.', git: 'son' },
        { etiket: 'b', kim: 'usta', yazi: 'Acelesi yok, teyze bekler.' },
      ],
      varis: [{ kim: 'teyze', yazi: 'Sarsmadan getirdin, eline sağlık.', bayrakVarsa: { [`${ilce}-1-memnun`]: true } }, { kim: 'teyze', yazi: 'Biraz sallandık ama geldik.', bayrakVarsa: { [`${ilce}-1-memnun`]: false } }, { kim: 'sen', yazi: 'Yine beklerim.' }],
      yolda: [{ kim: 'teyze', yazi: 'Şu köşede az dur, bir şey diyeceğim.' }, { kim: 'sen', yazi: 'Dinliyorum teyze.' }],
      arar: [{ kim: 'dayi', yazi: 'Yeğenim, ustanın işini bitirmişsin. Sırada odun var.' }, { kim: 'sen', yazi: 'Hallederim dayı.' }],
      imza: [{ kim: 'usta', yazi: 'Ver bakalım şu defteri, imzayı atayım.' }],
    },
    gorevler: [
      { id: `${ilce}-1`, ad: 'Örnek: un ve yolcu', veren: 'usta', ozet: 'Depodan un yükle, teyzeyi al, köye götür.', odul: 900, arac: ['kamyonet', 'panelvan'], hava: 'kar', mevsim: 'kis', adimlar: [
        { tur: 'konus', kisi: 'usta', konusma: 'selam' },
        { tur: 'sart', bayrakVarsa: { [`${ilce}Ornek`]: 'un' }, degilse: 'teyze-al' },
        { tur: 'ver', bildir: 'Önce depoya' },
        { tur: 'yukle', id: 'yukle', yer: 'depo', yuk: { tur: 'un', adet: 6, ad: '6 çuval un' }, kisiler: { usta: 'depo-kisi' } },
        { tur: 'yolcu', id: 'teyze-al', kisi: 'teyze' },
        { tur: 'gez', id: 'gez', yerler: ['durak', { yer: 'kose', soz: { kim: 'teyze', yazi: 'Eskiden burada kimse oturmazdı.' } }], dur: true, depo: true, yazi: 'Teyzenin eski yerlerine uğra' },
        { tur: 'konus', kisi: 'teyze', konusma: 'yolda' }, // yolcu arabada otururken konuşulur
        { tur: 'indir', kisi: 'teyze', yer: 'koy', memnuniyet: true, sure: 'oto', nokta: 'gez', sohbet: [{ kim: 'teyze', yazi: 'Yavaş sür, un dökülmesin.' }, { kim: 'sen', yazi: 'Merak etme teyze.' }] },
        { tur: 'yukle', yer: 'koy', yuk: { tur: 'kuru', adet: 2, ad: '2 çuval kuru ot' }, bayrakVarsa: { [`${ilce}Ornek`]: 'teyze' } },
        { tur: 'bosalt', yer: 'koy', depo: true, bitince: { soz: { kim: 'teyze', yazi: 'Depoya da biraz yakıt koydurdum.' } } },
        { tur: 'konus', kisi: 'teyze', konusma: 'varis' },
      ] },
      { id: `${ilce}-2`, ad: 'Örnek: odun', veren: 'dayi', ozet: 'Yol kenarındaki odunları topla.', odul: 600, sart: { bitti: [`${ilce}-1`] }, adimlar: [
        { tur: 'telefon', kisi: 'dayi', konusma: 'arar' },
        { tur: 'topla', yerler: [kenar(Y.inis), kenar(Y.kalan), kenar(Y.eczane)], ad: 'odun', eylem: 'Odunu al', yazi: 'Odunları topla' },
        { tur: 'bekle', sn: 5, yer: 'depo', yazi: 'Depoda bekle' },
        { tur: 'bekle', sn: 4, yer: 'depo-kisi', kip: 'yaya', yazi: 'Deponun önünde bekle', bozukAraba: { ...yol(Y.araba, 'Duran araba'), yon: Y.araba.yon, arac: 'suv', renk: '#8a2f2b' } },
        { tur: 'sefer', yerler: ['durak', 'kose'] },
        { tur: 'islem', yer: 'depo-kisi', kip: 'yaya', eylem: 'Odunları istifle', sn: 4, sure: 120, yigin: 'kar', bitince: { bayrak: { [`${ilce}Odun`]: true }, bildir: 'Odunlar istiflendi' } },
      ] },
      { id: `${ilce}-3`, ad: 'Örnek: imza', veren: 'usta', ozet: 'Usta defteri imzalayacak.', odul: 1500, imza: true, sart: { bitti: [`${ilce}-2`], bayrak: { [`${ilce}Odun`]: true } }, adimlar: [
        { tur: 'konus', kisi: 'usta', konusma: 'imza' },
        { tur: 'git', yer: { koy: Y.koy.ad }, dur: true, yazi: 'Defteri köye götür', arac: 'kesif', aracYazi: 'Emanet 4x4\'e geç' },
        { tur: 'git', yer: 'kose', dur: true, kip: 'arac', yazi: 'Köşeye dön', depo: true, arac: ['kamyon', 'kamyonet'], aracYazi: 'Emanet kamyona geç' },
      ] },
    ],
  };
};
