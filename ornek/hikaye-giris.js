// Hikâyeli giriş kartları ("Dayının Defteri"), sekiz ilçe. giris.js'teki GIRIS biçimi: { ust, baslik, alt, kartlar, ilkIsler }.
// hikaye.js kurulurken GIRIS'in üstüne yazar; hikâye kapalıysa giris.js'teki metin olduğu gibi kalır.
//   girisKartlari(basladi)  basladi false: gurbetten dönüş (önsöz bu ilçede başlayacak) · true: hikâye başka ilçede başlamış, ilçenin kısa kartı
import { ILCELER } from './ilce.js';
import { SOZLER } from './hikaye-defter.js';

// alt: ilçenin yalnız emin olunan bir özelliği (kaynak: giris.js'teki `not` satırları) · kim: arabanın yanında bekleyen (hikaye-onsoz.js KISI)
const YAZI = {
  dogubayazit: { alt: 'Ağrı Dağı\'nın eteğinde, sınırın kıyısında', kim: 'Tamirci Şerif Usta' },
  merkez: { alt: 'İlin kalbi, Murat Nehri\'nin yanında', kim: 'Otogar emanetçisi Gülizar Abla' },
  diyadin: { alt: 'Kaplıcaların ve Murat Kanyonu\'nun yurdu', kim: 'Kaplıca bekçisi Hıdır Emmi' },
  taslicay: { alt: 'Balık Gölü\'ne çıkan yolun başı', kim: 'Balıkçı Sülo' },
  eleskirt: { alt: 'İlin batı kapısı', kim: 'Kar küreyici Karcı Yusuf' },
  hamur: { alt: 'Merkezin güneyinde, yol üstünde', kim: 'Kilimci Bese Nine' },
  tutak: { alt: 'Murat Nehri\'nin kıyısında', kim: 'Davulcu Sait Usta' },
  patnos: { alt: 'Süphan Dağı\'nın eteğinde', kim: 'Kantarcı Mirza' },
};

export function girisKartlari(basladi) {
  const G = {};
  for (const id in YAZI) {
    const Y = YAZI[id], soz = SOZLER.find((s) => s[0] === id);
    G[id] = {
      ust: 'Ağrı', baslik: ILCELER[id]?.ad ?? soz[1], alt: Y.alt, ilkIsler: [],
      kartlar: basladi ? [`Dayının defterinde bu ilçenin de bir satırı var: ${soz[3]}.`] : [
        'Yıllar sonra gurbetten Ağrı\'ya döndün.',
        `Rıza Dayı'n sana eski arabasını bıraktı. ${Y.kim} arabanın yanında bekliyor.`,
        'Torpidoda eski bir defter duruyor. Kapağında "ROTA AĞRI" yazıyor.',
      ],
    };
  }
  return G;
}
