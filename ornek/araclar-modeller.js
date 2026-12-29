// Doğubayazıt araç modelleri (kodla, marka/logo ve hazır model yok).
// 7 araç: eski tip sedan, hatchback, kamyonet/pikap, köy minibüsü, traktör (+ isteğe bağlı römork), panelvan, taksi.
// Sözleşme: aracModeliOlustur(tur, sec?) →
//   { grup, tekerler: [Mesh], onlar: [Object3D], renkAyarla(css), plakaAyarla(yazi),
//     direksiyon: Object3D, ibreler: { hiz(kmh), devir(rpm) }, kabinGoz(v), icGorunum(acik),
//     lambalar(durum), farlar(gece), farNoktalari: [{x,y,z}], stopNoktalari: [{x,y,z}],
//     surusAyar: { maxHiz, ivme, fren, donus, agirlik, yerdenYukseklik, tekerYaricap, aks }, ... }
// Köy minibüsü ayrıca: koltuklar: [{x,y,z}], kapi: {x,z}, kapiAc(t), yolcuAyarla(n), R.
// Traktör ayrıca: romorkAyarla(acik), romorkAcikMi().
// Bütçe: durağan parçalar birlestirStatik ile birleşir; araç başına ≤ 10 çizim, telefonda ≤ 10 bin üçgen; eskitme.js yalnız dış yüzeye uygulanır.
// sec.ic === false → trafik/park için hafif sade iç mekân.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { birlestirStatik } from './birlestir.js';
import { eskit } from './eskitme.js';
import { Ag, C, LAMBA, lambaMalzemesiKur, aracIciKur } from './arac-ic.js';
import { sporArabaOlustur, SPOR_SURUS } from './arac-gercekci.js';
import { luksArabaOlustur, LUKS_SURUS } from './arac-luks.js';
import { buyuksuvOlustur, BUYUKSUV_SURUS } from './arac-buyuksuv.js';
import { sportifOlustur, SPORTIF_SURUS } from './arac-sportif.js';
import { suvOlustur, SUV_SURUS } from './arac-suv.js';
import { makamOlustur, MAKAM_SURUS } from './arac-makam.js';
import { pikapOlustur, PIKAP_SURUS } from './arac-pikap.js';
import { stationOlustur, STATION_SURUS } from './arac-station.js';
import { kamyonOlustur, KAMYON_SURUS } from './arac-kamyon.js';
import { motorOlustur, MOTOR_SURUS } from './arac-motor.js';
import { enduroOlustur, ENDURO_SURUS } from './arac-enduro.js';
import { hiperOlustur, HIPER_SURUS } from './arac-hiper.js';
import { nakedOlustur, NAKED_SURUS } from './arac-naked.js';
import { sedanOlustur } from './arac-sedan.js';
import { hatchbackOlustur } from './arac-hatchback.js';
import { kamyonetOlustur, panelvanOlustur } from './arac-ticari.js';
import { koyMinibusuOlustur } from './arac-koy-minibus.js';
import { traktorOlustur } from './arac-traktor.js';
import { bicerdoverOlustur } from './arac-bicerdover.js';
import { tirOlustur } from './arac-tir.js';
import { otobusOlustur } from './arac-otobus.js';
import { kesifAraciOlustur } from './arac-kesif.js';
import { kesif2AraciOlustur } from './arac-kesif2.js'; // yeni gövde (?kesif=eski: eski gövde)

const PLAKA_ONBELLEK = new Map();
const HARFLER = 'ABCDEFGHKLMNPRSTUVYZ';

export function rastgelePlaka(onEk = '') {
  const h = () => HARFLER[Math.floor(Math.random() * HARFLER.length)];
  const n = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
  if (onEk === 'T') return `04 T ${String(n(1000, 9999))}`;
  const tur = Math.floor(Math.random() * 3);
  if (tur === 0) return `04 ${h()}${h()} ${n(100, 999)}`;
  if (tur === 1) return `04 ${h()}${h()}${h()} ${n(10, 99)}`;
  return `04 ${h()} ${n(1000, 9999)}`;
}

// D100 Gürbulak sınır yolu tırları için Türk (TR) veya İran (IR) plaka biçimi (firma adı yok)
const TR_TIR_IL = ['04', '34', '06', '65', '25', '33', '27', '16', '35'];
const IR_HARF = 'ABCDEFGHKLMNPRST';
export function rastgeleTirPlaka(ulke = 'TR') {
  const n = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
  if (ulke === 'IR') {
    const lh = IR_HARF[Math.floor(Math.random() * IR_HARF.length)];
    return `IR ${n(11, 88)} ${n(100, 999)} ${lh}${n(11, 99)}`;
  }
  const il = TR_TIR_IL[Math.floor(Math.random() * TR_TIR_IL.length)];
  const h1 = HARFLER[Math.floor(Math.random() * HARFLER.length)];
  const h2 = HARFLER[Math.floor(Math.random() * HARFLER.length)];
  return `${il} ${h1}${h2} ${n(100, 999)}`;
}

export const GARAJ_RENKLERI = [
  { ad: 'Kiremit', hex: '#c44d2d' },
  { ad: 'Beyaz', hex: '#f0eee6' },
  { ad: 'Gümüş', hex: '#b6bcc4' },
  { ad: 'Mavi', hex: '#2b6396' },
  { ad: 'Kırmızı', hex: '#b82924' },
  { ad: 'Taksi Sarı', hex: '#f2be1a' },
  { ad: 'Zeytin', hex: '#4b664f' },
  { ad: 'Lacivert', hex: '#1e3a5f' },
  { ad: 'Bordo', hex: '#6e2028' },
  { ad: 'Antrasit', hex: '#2f333a' },
];

export const ARAC_TURLERI = [
  {
    tur: 'sedan',
    ad: 'Eski Taksi',
    etiket: 'Taksi · eski',
    aciklama: 'Doğubayazıt sokaklarının tanıdık 3 kutulu klasiği; başlangıç aracın. Taksicilik onunla yapılır; yeni taksi daha çok kazandırır.',
    varsayilanRenk: '#c44d2d',
    varsayilanPlaka: '04 AGR 04',
    surusAyar: { maxHiz: 29.5, ivme: 8.6, fren: 16.0, donus: 1.0, agirlik: 1080, yerdenYukseklik: 0.21, tekerYaricap: 0.34, aks: 2.58 },
  },
  {
    tur: 'hatchback',
    ad: 'Hatchback',
    etiket: 'Şehir',
    aciklama: 'Kompakt, atik ve kıvrak. Çarşının dar sokaklarında rahat dönüş ve güçlü fren.',
    varsayilanRenk: '#2b6396',
    varsayilanPlaka: '04 DB 418',
    surusAyar: { maxHiz: 31.0, ivme: 9.8, fren: 17.5, donus: 1.14, agirlik: 960, yerdenYukseklik: 0.19, tekerYaricap: 0.315, aks: 2.48 },
  },
  {
    tur: 'kamyonet',
    ad: 'Kamyonet / Pikap',
    etiket: 'Yük',
    aciklama: 'Tek kabin, ahşap korkuluklu açık kasa. Bozuk köy yolları ve yük taşımak için yüksek şasi.',
    varsayilanRenk: '#ebe7dc',
    varsayilanPlaka: '04 KM 704',
    surusAyar: { maxHiz: 26.0, ivme: 7.4, fren: 14.2, donus: 0.90, agirlik: 1850, yerdenYukseklik: 0.31, tekerYaricap: 0.39, aks: 3.00 },
  },
  {
    tur: 'minibus',
    ad: 'Köy Minibüsü',
    etiket: 'Yolcu · 15',
    aciklama: '15 kişilik köy servisi. Sürgülü yan kapı, tavan bagajı ve içeriden görünen koltuk sıraları.',
    varsayilanRenk: '#f2f0e8',
    varsayilanPlaka: '04 M 0412',
    surusAyar: { maxHiz: 24.0, ivme: 6.2, fren: 13.0, donus: 0.82, agirlik: 2850, yerdenYukseklik: 0.28, tekerYaricap: 0.36, aks: 3.40 },
  },
  {
    tur: 'traktor',
    ad: 'Traktör',
    etiket: 'Tarım',
    aciklama: 'İri dişli arka tekerlekler, yüksek çekiş gücü ve isteğe bağlı saman yüklü çiftlik römorku.',
    varsayilanRenk: '#b82924',
    varsayilanPlaka: '04 TR 284',
    surusAyar: { maxHiz: 12.5, ivme: 5.5, fren: 11.5, donus: 0.95, agirlik: 3200, yerdenYukseklik: 0.48, tekerYaricap: 0.56, aks: 2.15 },
  },
  {
    tur: 'panelvan',
    ad: 'Panelvan',
    etiket: 'Ticari',
    aciklama: 'Kapalı kasalı dağıtım aracı. Geniş yük hacmi, çift arka kapı ve ağır ticari süspansiyon.',
    varsayilanRenk: '#e9e8e2',
    varsayilanPlaka: '04 PV 590',
    surusAyar: { maxHiz: 27.0, ivme: 7.2, fren: 14.5, donus: 0.88, agirlik: 2200, yerdenYukseklik: 0.25, tekerYaricap: 0.35, aks: 3.15 },
  },
  {
    tur: 'taksi',
    ad: 'Taksi',
    etiket: 'Hizmet',
    aciklama: 'Sarı şehir taksisi, ışıklı tepe tabelası ve damalı yan şerit. Hızlı ve çevik.',
    varsayilanRenk: '#f2be1a',
    varsayilanPlaka: '04 T 0421',
    surusAyar: { maxHiz: 30.5, ivme: 9.2, fren: 16.8, donus: 1.06, agirlik: 1120, yerdenYukseklik: 0.20, tekerYaricap: 0.34, aks: 2.62 },
  },
  {
    tur: 'bicerdover',
    ad: 'Biçerdöver',
    etiket: 'Hasat',
    aciklama: 'Geniş kesim tablalı, döner makaralı ve tahıl tanklı biçerdöver. Olgun buğday ve arpa tarlalarını biçer.',
    varsayilanRenk: '#2d7a36',
    varsayilanPlaka: '04 B 204',
    surusAyar: { maxHiz: 5.0, ivme: 3.4, fren: 10.5, donus: 0.78, agirlik: 8400, yerdenYukseklik: 0.44, tekerYaricap: 0.78, aks: 2.90 },
  },
  {
    tur: 'spor',
    ad: 'Spor Roadster',
    etiket: 'Spor',
    aciklama: 'Üstü açık, iki kişilik, alçak spor araba. Pürüzsüz gövde, vernikli boya ve ortam yansıması; 250 km/sa. Toprak yol için değil.',
    varsayilanRenk: '#b3141b',
    varsayilanPlaka: '04 SPR 04',
    surusAyar: { ...SPOR_SURUS },
  },
  {
    tur: 'luks',
    ad: 'Lüks GT',
    etiket: 'Lüks GT',
    aciklama: 'Büyük, ağır ve çok güçlü 2+2 gran turizmo. Uzun kaput, akan arka, 21" jantlar; konyak deri, ceviz, geniş dijital ekran. ~300 km/sa, yumuşak süspansiyon. Toprak yol için değil.',
    varsayilanRenk: '#101a31',
    varsayilanPlaka: '04 GT 04',
    surusAyar: { ...LUKS_SURUS },
  },
  {
    tur: 'buyuksuv',
    ad: 'Tendürek V8',
    etiket: 'Büyük SUV',
    aciklama: 'Büyük, ağır ve çok güçlü lüks arazi aracı: ikiz turbo V8, dört çeker, 24" jantlar, ince LED farlar, boydan boya stop çizgisi. İçeride bordo delikli deri, koyu ahşap, yüzer iki ekran, cam tavan. 290 km/sa; karda ve toprakta da gider.',
    varsayilanRenk: '#0b0c0e',
    varsayilanPlaka: '04 TD 635',
    surusAyar: { ...BUYUKSUV_SURUS },
  },
  {
    tur: 'sportif',
    ad: 'Sportif Hatch',
    etiket: 'Sportif',
    aciklama: 'Günümüzün 5 kapılı sıcak hatch\'i: alçak duruş, 18" jantlar, kırmızı kaliperler, ince LED farlar. İçeride dijital gösterge, büyük orta ekran, düz tabanlı spor direksiyon, spor koltuklar. Otomatik vites, 250 km/sa.',
    varsayilanRenk: '#e9ebee',
    varsayilanPlaka: '04 SH 250',
    surusAyar: { ...SPORTIF_SURUS },
  },
  {
    tur: 'motor',
    ad: 'Süper Sport',
    etiket: 'Motosiklet',
    aciklama: 'İki tekerlekli 1000 cc süper sport: sivri burun ve ince LED farlar, ters altın çatal, radyal kaliperli çift disk, alüminyum şasi ve salıncak, kısa egzoz. Virajda yatar, durunca sürücü ayağını yere koyar. 299 km/sa.',
    varsayilanRenk: '#b5121b',
    varsayilanPlaka: '04 SS 1000',
    surusAyar: { ...MOTOR_SURUS },
  },
  {
    tur: 'suv',
    ad: 'Lüks SUV',
    etiket: 'SUV',
    aciklama: 'Kupe çizgili lüks kompakt SUV: yüksek oturuş, yüzen siyah tavan, çok ince LED farlar, 20" siyah jantlar. İçeride krem deri, dijital gösterge ve büyük orta ekran. Otomatik, dört çeker, 230 km/sa.',
    varsayilanRenk: '#a8836c',
    varsayilanPlaka: '04 LS 404',
    surusAyar: { ...SUV_SURUS },
  },
  {
    tur: 'makam',
    ad: 'Makam Sedan',
    etiket: 'Makam',
    aciklama: 'Büyük, rahat dört kapılı sedan: geniş krom çıtalı ızgara, iki projektörlü LED farlar, krom cam çerçevesi, cam tavan, 18" jantlar. İçeride kestane deri, dijital gösterge ve büyük orta ekran. Otomatik, 210 km/sa.',
    varsayilanRenk: '#0f3322',
    varsayilanPlaka: '04 MS 004',
    surusAyar: { ...MAKAM_SURUS },
  },
  {
    tur: 'pikap',
    ad: 'Çift Kabin Pikap',
    etiket: 'Pikap',
    aciklama: 'Dört kapılı, dört çeker iş ve köy aracı: açık kasa, takla demiri, kalın plastik dodikler, bloklu arazi lastikleri, basamak boruları ve çelik arka tampon. Kasasına yük alır, taşıma işlerinde kullanılır. Dizel, 180 km/sa.',
    varsayilanRenk: '#a5441b',
    varsayilanPlaka: '04 PK 004',
    surusAyar: { ...PIKAP_SURUS },
  },
  {
    tur: 'kamyon',
    ad: 'Kasalı Kamyon',
    etiket: 'Yük · kasalı',
    aciklama: 'Orta boy köy kamyonu: motoru kabinin altında, arkası çift tekerli, ahşap tabanlı ve kapaklı açık kasa, üstünde parmaklık. Saman balyası, çuval ve güğüm taşır; yük arttıkça kasada görünür. Ağırdır, geç durur. Dizel, 90 km/sa.',
    varsayilanRenk: KAMYON_SURUS.renk ?? '#3f7fa6',
    varsayilanPlaka: '04 KA 390',
    surusAyar: { ...KAMYON_SURUS },
  },
  {
    tur: 'otobus',
    ad: 'Şehirlerarası Otobüs',
    etiket: 'Yolcu · 45',
    aciklama: '13 metrelik uzun yol otobüsü: 2+1 düzende 45 koltuk, büyük ön cam, öne sarkan aynalar, açılan kapılar ve bagajlar, ışıklı güzergâh tabelası. Otogardan yolcu alıp komşu ilçelere sefer yapar. 95 km/sa.',
    varsayilanRenk: '#f2f0e8',
    varsayilanPlaka: '04 AB 404',
    surusAyar: { maxHiz: 27.8, ivme: 4.6, fren: 11.0, donus: 1.35, agirlik: 14200, yerdenYukseklik: 0.29, tekerYaricap: 0.51, aks: 6.82, burun: 6.5, yariEn: 1.28, oz: { tutunmaG: 0.60, vitesGecis: 0.38 } },
  },
  {
    tur: 'station',
    ad: 'Emektar Station',
    etiket: 'Emektar',
    aciklama: 'Eski usul, köşeli köy station\'ı: krom tamponlar ve ızgara, krom çerçeveli dikdörtgen farlar, sac jantlar, port bagaj, upuzun bagaj. İçeride ibreli gösterge, düz vites, kahverengi dokuma koltuklar. Yavaş ama kaldırımda bile sarsmaz. 104 km/sa.',
    varsayilanRenk: '#3d8a86',
    varsayilanPlaka: '04 ES 086',
    surusAyar: { ...STATION_SURUS },
  },
  {
    tur: 'kesif',
    ad: 'Keşif 4x4',
    etiket: 'Arazi 4x4',
    aciklama: 'Köy yolları, çamur ve kar için 5 kapılı keşif aracı: 34 bloklu çamur lastikleri, vinçli çelik tampon, şnorkel, tavan bagajı ve LED bar. Dört teker ayrı süspansiyon, 4H / 4L, çamurda patinaj ve batma. Asfalt dışı için yapıldı.',
    varsayilanRenk: '#b5541c',
    varsayilanPlaka: '04 AG 404',
    // garajdaki değerler için (sürüşü kipler/arazi.js'teki AraziSurus yapar: surus.js ARAZI)
    surusAyar: { maxHiz: 33.0, ivme: 7.0, fren: 13.5, donus: 0.86, agirlik: 2100, yerdenYukseklik: 0.28, tekerYaricap: 0.40, aks: 3.10 },
  },
  {
    tur: 'enduro',
    ad: 'Enduro',
    etiket: 'Arazi motosikleti',
    aciklama: 'Ağrı\'nın toprak yolları için 450 cc arazi motosikleti: 21" ön, 18" arka telli jantlar ve kabaralı lastikler, uzun yollu çatal, yüksek çamurluk, LED far maskesi, el korumaları, karter koruması. Sürücü dik oturur; virajda yatar. 160 km/sa.',
    varsayilanRenk: '#e2671b',
    varsayilanPlaka: '04 EN 450',
    surusAyar: { ...ENDURO_SURUS },
  },
  {
    tur: 'hiper',
    ad: 'Hiper Sport',
    etiket: 'Motosiklet',
    aciklama: 'V4 motorlu en uç süper sport: keskin kırımlı katmanlı kaporta, burunda büyük hava girişleri ve ince LED farlar, uzun füme ön cam, altın çatal ve 330 mm radyal frenler, tek kollu salıncak, motorun altında büyük egzoz ve iki katlı titanyum uç. 299 km/sa.',
    varsayilanRenk: '#0b0b0d',
    varsayilanPlaka: '04 HS 1100',
    surusAyar: { ...HIPER_SURUS },
  },
  {
    tur: 'naked',
    ad: 'Çıplak Motosiklet',
    etiket: 'Motosiklet',
    aciklama: 'Kaportasız 900 cc cadde motosikleti: açıkta motor, bronz boru şasi, geniş gidon, gidonla dönen küçük LED far maskesi, omuzlu depo ve yan kanatlar, altın çatal, sağda kısa egzoz. Sürücü yarı dik oturur; şehirde rahat, virajda çevik. 235 km/sa.',
    varsayilanRenk: '#1f5a70',
    varsayilanPlaka: '04 NK 900',
    surusAyar: { ...NAKED_SURUS },
  },
];

// Yan profil (z, y) → X ekseninde uzatılmış bevel'lı gövde geometrisi (köşe renkli)
function profilGeo(noktalar, genislik, bevel = 0.04, seg = 2, renkHex = null) {
  const s = new THREE.Shape();
  noktalar.forEach(([z, y], i) => (i === 0 ? s.moveTo(z, y) : s.lineTo(z, y)));
  s.closePath();
  const depth = Math.max(0.02, genislik - 2 * bevel);
  const g = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel * 0.85,
    bevelSegments: bevel > 0 ? seg : 0,
    curveSegments: 2,
  });
  g.translate(0, 0, -depth * 0.5);
  g.rotateY(-Math.PI / 2);
  const ni = g.index ? g.toNonIndexed() : g;
  if (ni !== g) g.dispose();
  ni.computeVertexNormals();
  if (renkHex) {
    const col = C(renkHex), n = ni.attributes.position.count, cl = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { cl[i * 3] = col.r; cl[i * 3 + 1] = col.g; cl[i * 3 + 2] = col.b; }
    ni.setAttribute('color', new THREE.BufferAttribute(cl, 3));
  }
  return ni;
}

// Çamurluk kemeri yayı (arkadan öne)
function kemerNoktalari(zc, yc, r, yAlt, adim = 8) {
  const a0 = Math.asin(Math.max(-0.95, Math.min(0.95, (yAlt - yc) / r)));
  const pts = [];
  for (let i = 0; i <= adim; i++) {
    const a = Math.PI - a0 - ((Math.PI - 2 * a0) * i) / adim;
    pts.push([zc + r * Math.cos(a), yc + r * Math.sin(a)]);
  }
  return pts;
}

// İnce, inandırıcı dış dikiz aynası (kabin gözünden kaba kutu değil: ince 2,4–2,8 cm kapak, sürücüye hafif dönük ayna camı, kapı/A direğine tam oturan sap)
function disAynaEkle(ayr, {
  s, xKapi, y, z, yTaban = y - 0.06, en = 0.135, yuk = 0.088, kalin = 0.025, kolUzun = 0.09,
  ticari = false, sapsiz = false, ustBag = null, altBag = null, kapakRenk = '#24272c',
}) {
  const KOYU = '#1b1d22', CAM = '#9bb2c4';
  const xIc = s * (xKapi + kolUzun);
  const xDis = s * (xKapi + kolUzun + en);
  const cx = (xIc + xDis) * 0.5;
  const aciY = -s * 0.16; // sürücüye hafif dönük doğal ayna açısı
  const m = new THREE.Matrix4().makeTranslation(cx, y, z).multiply(new THREE.Matrix4().makeRotationY(aciY));

  if (!sapsiz) {
    if (ticari) {
      const ub = ustBag ?? [s * (xKapi - 0.04), y + yuk * 0.36, z + 0.01];
      const ab = altBag ?? [s * (xKapi - 0.04), y - yuk * 0.36, z + 0.01];
      ayr.boru(ub, [cx, y + yuk * 0.34, z], 0.011, KOYU, 5);
      ayr.boru(ab, [cx, y - yuk * 0.34, z], 0.011, KOYU, 5);
    } else {
      // Binek araç: doğrudan kapı sacına oturan taban + yukarı-dışarı eğik ince ayna sapı (havada durmaz!)
      ayr.kutu(s > 0 ? xKapi - 0.02 : -(xKapi + 0.02), s > 0 ? xKapi + 0.02 : -(xKapi - 0.02), yTaban - 0.035, yTaban + 0.008, z - 0.025, z + 0.045, KOYU);
      ayr.boru([s * (xKapi - 0.005), yTaban - 0.006, z + 0.012], [s * (xKapi + kolUzun + 0.025), y - 0.004, z + 0.004], 0.013, KOYU, 6, 0.010);
    }
  }

  // İnce dış ayna kabuğu (öne doğru hafif yuvarlatılmış, yalnızca 2,4–2,8 cm kalınlık!)
  ayr.ekle(new THREE.BoxGeometry(en, yuk, kalin), kapakRenk, m);
  // Arka kapak üst/ön hafif ince pahı (aerodinamik profil)
  const mArka = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, kalin * 0.42));
  ayr.ekle(new THREE.BoxGeometry(en * 0.88, yuk * 0.84, kalin * 0.55), kapakRenk, mArka);
  // Sürücüye bakan (-Z) ince ayna çerçevesi ve parlak ayna camı
  const mCam = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -kalin * 0.52));
  ayr.ekle(new THREE.BoxGeometry(en - 0.014, yuk - 0.014, 0.004), CAM, mCam);
}

// Ön cam silecek çifti (dış ayrıntı)
function silecekEkle(ayr, { xSol, xSag, yAlt, zAlt, boy = 0.44, egimY = 0.08, egimZ = -0.07 }) {
  const S = '#17191d';
  for (const bx of [xSol, xSag]) {
    ayr.boru([bx, yAlt, zAlt], [bx - boy * 0.88, yAlt + egimY, zAlt + egimZ], 0.011, S, 5);
    ayr.kutu(bx - boy * 0.94, bx - boy * 0.08, yAlt + egimY * 0.5 - 0.008, yAlt + egimY * 0.5 + 0.010, zAlt + egimZ * 0.5 - 0.010, zAlt + egimZ * 0.5 + 0.010, S);
  }
}

// Arka plaka lambası (yuva + gece parlayan lens)
function plakaLambasiEkle(ayr, lam, x, y, z) {
  ayr.kutu(x - 0.08, x + 0.08, y, y + 0.028, z - 0.032, z + 0.004, '#1b1d22');
  lam.kutu(x - 0.06, x + 0.06, y - 0.005, y + 0.010, z - 0.026, z - 0.004, '#ffe9b8', LAMBA.PLAKA);
}

// Kurgusal "04 ..." Türk veya "IR ..." İran geçiş plakası
function plakaMalzemesi(metin) {
  const temiz = String(metin || '04 AGR 04').toUpperCase().trim().slice(0, 15) || '04 AGR 04';
  if (typeof document === 'undefined') {
    const m = new THREE.MeshBasicMaterial({ color: '#f0eee6' });
    m.userData.outlineParameters = { visible: false };
    return m;
  }
  let tex = PLAKA_ONBELLEK.get(temiz);
  if (!tex) {
    const iranMi = temiz.startsWith('IR ');
    const goster = iranMi ? temiz.slice(3).trim() : temiz;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#f5f4ee'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = iranMi ? '#1e5099' : '#1b479e'; x.fillRect(0, 0, 32, 64);
    if (iranMi) {
      x.fillStyle = '#2e8a48'; x.fillRect(4, 6, 24, 6);
      x.fillStyle = '#ffffff'; x.fillRect(4, 12, 24, 6);
      x.fillStyle = '#c83428'; x.fillRect(4, 18, 24, 6);
    }
    x.fillStyle = '#ffffff'; x.font = '700 16px Barlow SC, system-ui, Arial, sans-serif';
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(iranMi ? 'IR' : 'TR', 16, 46);
    x.strokeStyle = '#181818'; x.lineWidth = 4; x.strokeRect(2, 2, 252, 60);
    x.fillStyle = '#141414'; x.font = `700 ${goster.length > 10 ? 27 : 33}px Barlow C, system-ui, Arial, sans-serif`;
    x.fillText(goster, 144, 34);
    tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    PLAKA_ONBELLEK.set(temiz, tex);
  }
  const m = new THREE.MeshBasicMaterial({ map: tex });
  m.userData.outlineParameters = { visible: false };
  return m;
}

function plakaMeshKur(yerler, metin) {
  const P = [], N = [], U = [];
  for (const { x = 0, y, z, w = 0.50, h = 0.11, arka = false } of yerler) {
    const hw = w * 0.5, hh = h * 0.5;
    if (!arka) {
      const a = [x - hw, y - hh, z], b = [x + hw, y - hh, z], c = [x + hw, y + hh, z], d = [x - hw, y + hh, z];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, 1);
      U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    } else {
      const a = [x + hw, y - hh, z], b = [x - hw, y - hh, z], c = [x - hw, y + hh, z], d = [x + hw, y + hh, z];
      P.push(...a, ...b, ...c, ...a, ...c, ...d);
      for (let i = 0; i < 6; i++) N.push(0, 0, -1);
      U.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, plakaMalzemesi(metin));
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// Tekerlek geometrisi (oyuk jant + 5/6 kol + isteğe bağlı dişli/traktör çavuş dişi; alt tam y = 0)
function tekerGeometrisiEkle(ag, {
  cx = 0, r = 0.34, en = 0.22, jantR = r * 0.60, kol = 5,
  disli = false, traktor = false, sol = true, mobil = false,
  lastikRenk = '#1d1e20', disRenk = '#252629', jantRenk = '#bfc3c8', gobekRenk = '#3b3e44',
}) {
  const seg = mobil ? (traktor ? 14 : 12) : (traktor ? 20 : 16);
  const sgn = sol ? 1 : -1;
  const hw = en * 0.5;
  const lugH = traktor ? r * 0.072 : disli ? r * 0.028 : 0;
  const rKarkas = r - lugH * 0.85;

  const prof = [
    new THREE.Vector2(jantR * 0.96, -hw * 0.88),
    new THREE.Vector2(rKarkas * 0.86, -hw * 1.02),
    new THREE.Vector2(rKarkas * 0.96, -hw * 0.92),
    new THREE.Vector2(rKarkas, -hw * 0.72),
    new THREE.Vector2(rKarkas, hw * 0.72),
    new THREE.Vector2(rKarkas * 0.96, hw * 0.92),
    new THREE.Vector2(rKarkas * 0.86, hw * 1.02),
    new THREE.Vector2(jantR * 0.96, hw * 0.88),
  ];
  const lastikG = new THREE.LatheGeometry(prof, seg).rotateZ(Math.PI / 2);
  lastikG.translate(cx, 0, 0);
  ag.ekle(lastikG, lastikRenk);

  if (traktor || disli) {
    const N = traktor ? (mobil ? 12 : 16) : (mobil ? 10 : 14);
    const lugW = en * (traktor ? 0.44 : 0.38);
    const lugD = (Math.PI * 2 * rKarkas / N) * (traktor ? 0.32 : 0.42);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < N; i++) {
      const a0 = (i / N) * Math.PI * 2;
      for (const side of [-1, 1]) {
        const a = a0 + (side > 0 ? Math.PI / N : 0);
        const rr = rKarkas + lugH * 0.35;
        p.set(cx + side * en * 0.22, Math.cos(a) * rr, Math.sin(a) * rr);
        e.set(a, traktor ? side * 0.42 : side * 0.2, 0, 'XYZ');
        q.setFromEuler(e);
        m.compose(p, q, sc);
        ag.ekle(new THREE.BoxGeometry(lugW, lugH, lugD), disRenk, m);
      }
    }
  }

  const jantDisk = new THREE.CylinderGeometry(jantR * 0.96, jantR * 0.96, en * 0.74, Math.min(seg, 14)).rotateZ(Math.PI / 2);
  jantDisk.translate(cx, 0, 0);
  ag.ekle(jantDisk, gobekRenk);

  const rimTorus = new THREE.TorusGeometry(jantR * 0.93, jantR * 0.11, 6, Math.min(seg, 16)).rotateY(Math.PI / 2);
  rimTorus.translate(cx + sgn * hw * 0.80, 0, 0);
  ag.ekle(rimTorus, jantRenk);

  const gobek = new THREE.CylinderGeometry(jantR * 0.28, jantR * 0.30, en * 0.24, 8).rotateZ(Math.PI / 2);
  gobek.translate(cx + sgn * hw * 0.76, 0, 0);
  ag.ekle(gobek, jantRenk);

  const kapak = new THREE.CylinderGeometry(jantR * 0.14, jantR * 0.14, en * 0.28, 8).rotateZ(Math.PI / 2);
  kapak.translate(cx + sgn * hw * 0.78, 0, 0);
  ag.ekle(kapak, gobekRenk);

  const kolSay = Math.max(4, kol);
  const kolBoy = jantR * 0.74;
  const kolKalin = jantR * (traktor ? 0.25 : 0.17);
  const m2 = new THREE.Matrix4(), q2 = new THREE.Quaternion(), e2 = new THREE.Euler(), p2 = new THREE.Vector3(), sc2 = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < kolSay; i++) {
    const a = (i / kolSay) * Math.PI * 2;
    p2.set(cx + sgn * hw * 0.81, Math.cos(a) * jantR * 0.48, Math.sin(a) * jantR * 0.48);
    e2.set(a, 0, 0);
    q2.setFromEuler(e2);
    m2.compose(p2, q2, sc2);
    ag.ekle(new THREE.BoxGeometry(en * 0.10, kolBoy, kolKalin), jantRenk, m2);
  }
}

function tekerTakimiKur(grup, korunan, {
  izOn, zOn, rOn, enOn,
  izArka = izOn, zArka, rArka = rOn, enArka = enOn,
  jantROn = rOn * 0.60, jantRArka = rArka * 0.60,
  kolOn = 5, kolArka = kolOn,
  disli = false, traktor = false, mobil = false, sade = false,
  jantRenk = '#bfc3c8', aksCubugu = false, malzemeFn = null,
}) {
  const tekerM = sade && mobil
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : malzemeFn
      ? malzemeFn('araba', { vertexColors: true, roughness: 0.78, metalness: 0.12 })
      : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.12 });

  // Sade trafik sürümü (ic: false): 4 teker tek Mesh (1 çizim) — mobil/masaüstü trafikte araç başına ≤ 3 çizim!
  if (sade) {
    const tekAg = new Ag();
    const sadeTeker = (cx, y, z, r, en, jantR, sol, kol) => {
      const a2 = new Ag();
      tekerGeometrisiEkle(a2, { cx: 0, r, en, jantR, kol, disli: false, traktor: false, sol, mobil: true, jantRenk });
      for (let i = 0; i < a2.P.length; i += 3) {
        tekAg.P.push(a2.P[i] + cx, a2.P[i + 1] + y, a2.P[i + 2] + z);
        tekAg.N.push(a2.N[i], a2.N[i + 1], a2.N[i + 2]);
        tekAg.C.push(a2.C[i], a2.C[i + 1], a2.C[i + 2]);
      }
    };
    sadeTeker(izOn, rOn, zOn, rOn, enOn, jantROn, true, kolOn);
    sadeTeker(-izOn, rOn, zOn, rOn, enOn, jantROn, false, kolOn);
    sadeTeker(izArka, rArka, zArka, rArka, enArka, jantRArka, true, kolArka);
    sadeTeker(-izArka, rArka, zArka, rArka, enArka, jantRArka, false, kolArka);
    const mesh = new THREE.Mesh(tekAg.geometri(true), tekerM);
    mesh.castShadow = !mobil;
    mesh.receiveShadow = true;
    mesh.userData.yaricap = rOn;
    grup.add(mesh);
    korunan.add(mesh);
    return { tekerler: [mesh], onlar: [], tekerM };
  }

  const tekerler = [], onlar = [];
  for (const sol of [true, false]) {
    const mil = new THREE.Group();
    mil.position.set(sol ? izOn : -izOn, rOn, zOn);
    grup.add(mil);

    const ag = new Ag();
    tekerGeometrisiEkle(ag, { cx: 0, r: rOn, en: enOn, jantR: jantROn, kol: kolOn, disli, traktor: false, sol, mobil, jantRenk });
    const mesh = new THREE.Mesh(ag.geometri(true), tekerM);
    mesh.castShadow = true; mesh.receiveShadow = true;
    mesh.userData.yaricap = rOn;
    mil.add(mesh);
    onlar.push(mil);
    tekerler.push(mesh);
  }

  const arkaAg = new Ag();
  tekerGeometrisiEkle(arkaAg, { cx: izArka, r: rArka, en: enArka, jantR: jantRArka, kol: kolArka, disli, traktor, sol: true, mobil, jantRenk });
  tekerGeometrisiEkle(arkaAg, { cx: -izArka, r: rArka, en: enArka, jantR: jantRArka, kol: kolArka, disli, traktor, sol: false, mobil, jantRenk });
  if (aksCubugu) {
    const milG = new THREE.CylinderGeometry(0.055, 0.055, izArka * 2 - enArka * 0.5, 8).rotateZ(Math.PI / 2);
    arkaAg.ekle(milG, '#242629');
  }
  const arkaMesh = new THREE.Mesh(arkaAg.geometri(true), tekerM);
  arkaMesh.position.set(0, rArka, zArka);
  arkaMesh.castShadow = true; arkaMesh.receiveShadow = true;
  arkaMesh.userData.yaricap = rArka;
  grup.add(arkaMesh);
  korunan.add(arkaMesh);
  tekerler.push(arkaMesh);
  return { tekerler, onlar, tekerM };
}

// Ortak malzeme kurucu:
// - disM: dış gövde + dış ayrıntılar (vertexColors + eskitme; ilk boyaKose köşe boya rengini tutar → 1 çizim!)
// - icM: temiz mat iç mekân (torpido, koltuklar, direksiyon, sürücü — çamur bulaşmaz; 1 çizim!)
// - camM: saydam cam (1 çizim)
// - lamba: 7 bağımsız emissive kanal (far, stop, geri, sol/sağ sinyal, plaka, iç aydınlatma — 1 çizim!)
function aracTabaniKur(turBilgi, sec, { kir = 0.24, camSaydam = 0.44, icDisOrtak = false } = {}) {
  const { renk = turBilgi.varsayilanRenk, plaka = turBilgi.varsayilanPlaka, malzeme: ozelM = null } = sec ?? {};
  const sade = sec?.ic === false;
  const mobil = !!sec?.mobil;
  const grup = new THREE.Group();
  grup.rotation.order = 'YXZ';
  grup.name = turBilgi.tur;

  const std = (oz) => (ozelM ? ozelM('araba', oz) : new THREE.MeshStandardMaterial(oz));
  const disM = sade
    ? (mobil ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.14 }))
    : std({ vertexColors: true, roughness: 0.42, metalness: 0.16 });
  if (!sade) eskit(disM, { kir });

  const icM = (sade || icDisOrtak) ? disM : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.04 });

  const camM = sade ? disM : new THREE.MeshStandardMaterial({
    color: '#1b2b36',
    roughness: 0.08,
    metalness: 0.28,
    transparent: true,
    opacity: Math.min(camSaydam, 0.34),
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  camM.userData.outlineParameters = { visible: false };

  const lamba = lambaMalzemesiKur();
  return { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade };
}

// Sade trafik modunda (sec.ic === false) plaka bloğunu dış ağa (disM) ekleyip 0 ek çizim harca; normal modda CanvasTexture plaka kur
function plakaEkle(grup, ayr, yerler, plaka, sade) {
  if (sade) {
    for (const { x = 0, y, z, w = 0.50, h = 0.11, arka = false } of yerler) {
      const dz = arka ? -0.008 : 0.008;
      ayr.kutu(x - w * 0.5, x + w * 0.5, y - h * 0.5, y + h * 0.5, Math.min(z, z + dz), Math.max(z, z + dz), '#eeece4');
    }
    return null;
  }
  const mesh = plakaMeshKur(yerler, plaka);
  grup.add(mesh);
  return mesh;
}

// Boyanan dış parçaları disM ile İLK sırada ekle → birlestirStatik sonrası ilk `boyaKose` köşe boya rengi olur!
function boyaMeshEkle(grup, geo, disM, boyaSayac) {
  const m = new THREE.Mesh(geo, disM);
  m.castShadow = true; m.receiveShadow = true;
  grup.add(m);
  boyaSayac.n += geo.attributes.position.count;
  return m;
}

function aracBitir({
  grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac,
  icSon, farNoktalari, stopNoktalari, ekRenk = null, ek = {},
}) {
  birlestirStatik(grup, korunan);
  // birlestirStatik ile birleşen disM ağı
  const disMesh = grup.children.find((c) => c.isMesh && c.material === disM && !korunan.has(c));

  return {
    grup,
    tekerler,
    onlar,
    direksiyon: icSon.direksiyon,
    ibreler: icSon.ibreler,
    kabinGoz: icSon.kabinGoz,
    icGorunum: icSon.icGorunum,
    farNoktalari,
    stopNoktalari,
    surusAyar: { ...turBilgi.surusAyar },
    renkAyarla(css) {
      if (!css) return;
      const yeni = C(css);
      if (disMesh?.geometry?.attributes?.color && boyaSayac.n > 0) {
        const col = disMesh.geometry.attributes.color;
        const arr = col.array;
        const limit = Math.min(boyaSayac.n, col.count);
        for (let i = 0; i < limit; i++) {
          arr[i * 3] = yeni.r; arr[i * 3 + 1] = yeni.g; arr[i * 3 + 2] = yeni.b;
        }
        col.needsUpdate = true;
      }
      ekRenk?.(yeni);
    },
    plakaAyarla(yazi) {
      const temiz = String(yazi ?? turBilgi.varsayilanPlaka).toUpperCase().trim().slice(0, 12) || turBilgi.varsayilanPlaka;
      if (plakaMesh) plakaMesh.material = plakaMalzemesi(temiz);
    },
    lambalar(durum) {
      lamba.guncelle(durum);
    },
    farlar(gece) {
      lamba.guncelle({ far: gece ? 1 : 0, ic: !!gece });
    },
    ...ek,
  };
}

// İçi BOŞ kabinli alt gövde kur: tam genişlikli ön kaput (+ arka bagaj varsa) + sol/sağ 8 cm kapı duvarları + taban sacı.
// Böylece kabin kamerasından torpido, direksiyon, kollar, pedallar ve orta konsol asla dış gövde bloğuyla kesilmez!
function kabinliAltGovdeEkle(grup, disM, boyaSayac, { onProfil, arkaProfil = null, yanProfil, genislik, bevel = 0.035, seg = 1, renk }) {
  const hw = genislik * 0.5;
  const duvar = 0.085;
  // Sol (+X) ve sağ (-X) çamurluk oyuklu yan gövde duvarları
  for (const s of [1, -1]) {
    const g = profilGeo(yanProfil, duvar, 0.015, 1, renk);
    g.translate(s * (hw - duvar * 0.5), 0, 0);
    boyaMeshEkle(grup, g, disM, boyaSayac);
  }
  // Ön motor kaputu bloğu (z >= kabin önü)
  if (onProfil) {
    boyaMeshEkle(grup, profilGeo(onProfil, genislik - 0.02, bevel, seg, renk), disM, boyaSayac);
  }
  // Arka bagaj / kargo bloğu (z <= kabin arkası)
  if (arkaProfil) {
    boyaMeshEkle(grup, profilGeo(arkaProfil, genislik - 0.02, bevel, seg, renk), disM, boyaSayac);
  }
}

// =====================================================================
// 1 & 7. ESKİ TİP SEDAN ve TAKSİ
// =====================================================================
function sedanKur(turBilgi, sec = {}, taksi = false) {
  const mobil = !!sec.mobil;
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: taksi ? 0.18 : 0.22,
    camSaydam: 0.42,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const yanProfil = [
    [-2.06, 0.34], [-1.72, 0.30],
    ...kemerNoktalari(-1.28, 0.34, 0.41, 0.30, mobil ? 6 : 8),
    [0.88, 0.29],
    ...kemerNoktalari(1.30, 0.34, 0.41, 0.29, mobil ? 6 : 8),
    [1.72, 0.30], [2.06, 0.35], [2.09, 0.56], [2.02, 0.78],
    [0.95, 0.87], [-1.52, 0.88], [-2.04, 0.85], [-2.08, 0.56],
  ];
  const onProfil = [[0.94, 0.34], [2.06, 0.35], [2.09, 0.56], [2.02, 0.78], [0.94, 0.87]];
  const arkaProfil = [[-2.06, 0.34], [-1.46, 0.34], [-1.46, 0.88], [-2.04, 0.85], [-2.08, 0.56]];
  kabinliAltGovdeEkle(grup, disM, boyaSayac, { onProfil, arkaProfil, yanProfil, genislik: 1.66, bevel: 0.035, seg: mobil ? 1 : 2, renk });

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), icAg = new Ag(), lam = new Ag();

  const x0 = 0.79, x1 = 0.63, y0 = 0.86, y1 = 1.43;
  const zF0 = 0.94, zF1 = 0.36, zR0 = -1.48, zR1 = -0.84;
  const FL0 = [x0, y0, zF0], FR0 = [-x0, y0, zF0], RL0 = [x0, y0, zR0], RR0 = [-x0, y0, zR0];
  const FL1 = [x1, y1, zF1], FR1 = [-x1, y1, zF1], RL1 = [x1, y1, zR1], RR1 = [-x1, y1, zR1];

  gov.dortgen(FR1, FL1, RL1, RR1, renk);
  gov.kutu(-x1, x1, y1 - 0.045, y1, zR1, zF1, renk);
  for (const s of [1, -1]) {
    gov.dikme([s * (x0 - 0.04), y0, zF0 - 0.04], [s * (x1 - 0.03), y1 - 0.02, zF1 - 0.03], 0.075, 0.08, renk);
    gov.dikme([s * (x0 - 0.04), y0, -0.18], [s * (x1 - 0.03), y1 - 0.02, -0.18], 0.075, 0.09, renk);
    gov.dikme([s * (x0 - 0.04), y0, zR0 + 0.08], [s * (x1 - 0.03), y1 - 0.02, zR1 + 0.06], 0.085, 0.20, renk);
    gov.dikme([s * (x1 - 0.02), y1 - 0.03, zF1], [s * (x1 - 0.02), y1 - 0.03, zR1], 0.06, 0.06, renk);
  }
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Tek katlı camlar (ciftYon = false; camM zaten DoubleSide): direklerin (A, B, C) ve kapı/tavan çerçevesinin tam içinde oturur!
  cam.dortgen([-0.74, y0 + 0.005, zF0 - 0.04], [0.74, y0 + 0.005, zF0 - 0.04], [0.59, y1 - 0.035, zF1 - 0.03], [-0.59, y1 - 0.035, zF1 - 0.03], '#1e303c', false);
  cam.dortgen([0.74, y0 + 0.015, zR0 + 0.08], [-0.74, y0 + 0.015, zR0 + 0.08], [-0.59, y1 - 0.035, zR1 + 0.06], [0.59, y1 - 0.035, zR1 + 0.06], '#1b2b36', false);
  for (const s of [1, -1]) {
    const xb = s * (x0 - 0.04), xt = s * (x1 - 0.03);
    const yb = y0 + 0.005, yt = y1 - 0.035;
    // Ön kapı yan camı (A sütunu arkası → B sütunu önü) ve arka kapı yan camı (B → C sütunu)
    if (s > 0) {
      cam.dortgen([xb, yb, zF0 - 0.07], [xb, yb, -0.15], [xt, yt, -0.15], [xt, yt, zF1 - 0.06], '#1c2d38', false);
      cam.dortgen([xb, yb, -0.21], [xb, yb, zR0 + 0.14], [xt, yt, zR1 + 0.11], [xt, yt, -0.21], '#1c2d38', false);
    } else {
      cam.dortgen([xb, yb, -0.15], [xb, yb, zF0 - 0.07], [xt, yt, zF1 - 0.06], [xt, yt, -0.15], '#1c2d38', false);
      cam.dortgen([xb, yb, zR0 + 0.14], [xb, yb, -0.21], [xt, yt, -0.21], [xt, yt, zR1 + 0.11], '#1c2d38', false);
    }
  }

  // Ergonomik araç içi + sürücü + 9/3 eller + kadran & ibreler
  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0.36, 1.15, -0.02],
    en: 1.44,
    yTaban: 0.38,
    yCamAlt: y0,
    yTavan: 1.38,
    zOnCamAlt: 0.92,
    zOnCamUst: 0.38,
    zArka: -1.30,
    arkaKoltukZ: -0.92,
    direksiyonR: 0.19,
    kolonEgim: 0.38,
    maxKmh: 180,
    maxRpm: 7000,
    ceketRenk: taksi ? '#2a3548' : '#3d4654',
  }, sec);

  const KOYU = '#202328', TAMPON = '#272a2f', KROM = '#d8d5cc';
  // Tamponlar + krom çıta + egzoz + silecekler + arka plaka lambası
  ayr.kutu(-0.87, 0.87, 0.38, 0.55, 2.06, 2.22, TAMPON);
  ayr.kutu(-0.84, 0.84, 0.46, 0.49, 2.21, 2.24, KROM);
  ayr.kutu(-0.87, 0.87, 0.38, 0.55, -2.22, -2.06, TAMPON);
  ayr.kutu(-0.84, 0.84, 0.46, 0.49, -2.24, -2.21, KROM);
  for (const s of [-1, 1]) {
    ayr.kutu(s * 0.82, s * 0.89, 0.39, 0.54, 1.82, 2.15, TAMPON);
    ayr.kutu(s * 0.82, s * 0.89, 0.39, 0.54, -2.15, -1.82, TAMPON);
  }
  ayr.boru([0.48, 0.34, -2.00], [0.48, 0.34, -2.24], 0.036, KROM, 8);
  silecekEkle(ayr, { xSol: 0.52, xSag: 0.02, yAlt: 0.90, zAlt: 0.93, boy: 0.44 });
  plakaLambasiEkle(ayr, lam, 0, 0.805, -2.10);

  // Ön panjur + far camları (LAMBA.FAR) + sol/sağ ön sinyaller (LAMBA.SOL/SAG_SINYAL)
  ayr.kutu(-0.44, 0.44, 0.59, 0.77, 2.07, 2.12, KOYU);
  for (const dy of [-0.045, 0, 0.045]) ayr.kutu(-0.41, 0.41, 0.675 + dy, 0.692 + dy, 2.11, 2.135, KROM);
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    ayr.kutu(s > 0 ? 0.44 : -0.84, s > 0 ? 0.84 : -0.44, 0.60, 0.77, 2.05, 2.10, KOYU); // far çerçevesi
    lam.kutu(s > 0 ? 0.45 : -0.74, s > 0 ? 0.74 : -0.45, 0.61, 0.76, 2.08, 2.13, '#fff4cb', LAMBA.FAR);
    lam.kutu(s > 0 ? 0.74 : -0.84, s > 0 ? 0.84 : -0.74, 0.61, 0.76, 2.06, 2.12, '#f49a1e', sinKanal);
    if (taksi) lam.kutu(s > 0 ? 0.48 : -0.68, s > 0 ? 0.68 : -0.48, 0.41, 0.48, 2.21, 2.24, '#ffe89c', LAMBA.FAR);
  }

  // Arka stop/fren (LAMBA.STOP), sol/sağ arka sinyal, geri vites (LAMBA.GERI)
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    ayr.kutu(s > 0 ? 0.32 : -0.82, s > 0 ? 0.82 : -0.32, 0.64, 0.82, -2.12, -2.07, KOYU);
    lam.kutu(s > 0 ? 0.50 : -0.74, s > 0 ? 0.74 : -0.50, 0.66, 0.80, -2.135, -2.10, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 0.74 : -0.82, s > 0 ? 0.82 : -0.74, 0.66, 0.80, -2.135, -2.10, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.34 : -0.48, s > 0 ? 0.48 : -0.34, 0.66, 0.76, -2.135, -2.10, '#f4f2ea', LAMBA.GERI);
  }
  ayr.kutu(-0.30, 0.30, 0.65, 0.81, -2.115, -2.07, KOYU);
  ayr.kutu(-0.32, 0.32, 0.81, 0.84, -2.125, -2.09, KROM);

  // Yan çıta, kapı çizgileri, kollar, çamurluk yan sinyali, dış aynalar (+ taksi damalı bant & tepe ışığı)
  for (const s of [-1, 1]) {
    const xY = s * 0.838;
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    ayr.kutu(xY - 0.015, xY + 0.015, 0.54, 0.60, -0.86, 0.84, TAMPON);
    ayr.kutu(xY - 0.018, xY + 0.018, 0.77, 0.81, -0.14, 0.02, KOYU);
    ayr.kutu(xY - 0.018, xY + 0.018, 0.77, 0.81, -0.78, -0.62, KOYU);
    lam.kutu(xY - 0.016, xY + 0.016, 0.70, 0.74, 0.74, 0.82, '#f49a1e', sinKanal); // yan çamurluk sinyali
    for (const zc of [0.56, -0.18, -0.84]) ayr.kutu(xY - 0.008, xY + 0.008, 0.34, 0.85, zc - 0.01, zc + 0.01, KOYU);
    disAynaEkle(ayr, { s, xKapi: 0.81, y: 0.935, yTaban: y0, z: 0.68, en: 0.13, yuk: 0.082, kalin: 0.024, kolUzun: 0.065, kapakRenk: TAMPON });
    if (taksi) {
      for (let i = 0; i < 12; i++) {
        const z0 = -0.82 + i * 0.135;
        ayr.kutu(xY - 0.014, xY + 0.014, 0.62, 0.675, z0, z0 + 0.135, (i & 1) ? '#171717' : '#f4c824');
        ayr.kutu(xY - 0.014, xY + 0.014, 0.675, 0.73, z0, z0 + 0.135, (i & 1) ? '#f4c824' : '#171717');
      }
    }
  }
  if (taksi) {
    ayr.kutu(-0.29, 0.29, y1, y1 + 0.045, -0.26, 0.02, '#1d1f23');
    lam.kutu(-0.26, 0.26, y1 + 0.045, y1 + 0.20, -0.24, 0.00, '#fff29c', LAMBA.PLAKA);
    ayr.kutu(-0.27, -0.23, y1 + 0.045, y1 + 0.205, -0.245, 0.005, '#1d1f23');
    ayr.kutu(0.23, 0.27, y1 + 0.045, y1 + 0.205, -0.245, 0.005, '#1d1f23');
    ayr.kutu(-0.27, 0.27, y1 + 0.185, y1 + 0.215, -0.245, 0.005, '#1d1f23');
  }

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 0.46, z: 2.248, w: 0.48, h: 0.105, arka: false },
    { x: 0, y: 0.73, z: -2.132, w: 0.50, h: 0.11, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, cMesh, lMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.79, zOn: 1.30, rOn: 0.34, enOn: 0.22,
    izArka: 0.79, zArka: -1.28, rArka: 0.34, enArka: 0.22,
    kolOn: 5, mobil, sade, jantRenk: taksi ? '#d2d5da' : '#c0c4ca', malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.59, y: 0.68, z: 2.13 }, { x: -0.59, y: 0.68, z: 2.13 }],
    stopNoktalari: [{ x: 0.62, y: 0.73, z: -2.14 }, { x: -0.62, y: 0.73, z: -2.14 }],
  });
}

// =====================================================================
// 2. HATCHBACK
// =====================================================================
function hatchbackKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: 0.18,
    camSaydam: 0.42,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const yanProfil = [
    [-1.82, 0.34], [-1.58, 0.29],
    ...kemerNoktalari(-1.20, 0.32, 0.39, 0.29, mobil ? 6 : 8),
    [0.82, 0.28],
    ...kemerNoktalari(1.22, 0.32, 0.39, 0.28, mobil ? 6 : 8),
    [1.62, 0.30], [1.88, 0.36], [1.91, 0.58], [1.80, 0.80],
    [0.92, 0.90], [-1.76, 0.92], [-1.85, 0.78], [-1.86, 0.50],
  ];
  const onProfil = [[0.92, 0.34], [1.88, 0.36], [1.91, 0.58], [1.80, 0.80], [0.92, 0.90]];
  const arkaProfil = [[-1.84, 0.34], [-1.62, 0.34], [-1.62, 0.92], [-1.76, 0.92], [-1.85, 0.78], [-1.86, 0.50]];
  kabinliAltGovdeEkle(grup, disM, boyaSayac, { onProfil, arkaProfil, yanProfil, genislik: 1.68, bevel: 0.035, seg: mobil ? 1 : 2, renk });

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), icAg = new Ag(), lam = new Ag();

  const x0 = 0.80, x1 = 0.65, y0 = 0.90, y1 = 1.47;
  const zF0 = 0.92, zF1 = 0.32, zR0 = -1.78, zR1 = -1.34;
  const FL0 = [x0, y0, zF0], FR0 = [-x0, y0, zF0], RL0 = [x0, y0, zR0], RR0 = [-x0, y0, zR0];
  const FL1 = [x1, y1, zF1], FR1 = [-x1, y1, zF1], RL1 = [x1, y1, zR1], RR1 = [-x1, y1, zR1];

  gov.dortgen(FR1, FL1, RL1, RR1, renk);
  gov.kutu(-x1, x1, y1 - 0.05, y1, zR1, zF1, renk);
  gov.kutu(-x1 + 0.02, x1 - 0.02, y1 - 0.04, y1 + 0.03, zR1 - 0.16, zR1 + 0.02, renk);
  for (const s of [1, -1]) {
    gov.dikme([s * (x0 - 0.04), y0, zF0 - 0.04], [s * (x1 - 0.03), y1 - 0.02, zF1 - 0.03], 0.075, 0.08, renk);
    gov.dikme([s * (x0 - 0.04), y0, -0.26], [s * (x1 - 0.03), y1 - 0.02, -0.28], 0.065, 0.09, renk);
    gov.dikme([s * (x0 - 0.05), y0, zR0 + 0.08], [s * (x1 - 0.04), y1 - 0.02, zR1 + 0.05], 0.09, 0.22, renk);
    gov.dikme([s * (x1 - 0.02), y1 - 0.03, zF1], [s * (x1 - 0.02), y1 - 0.03, zR1], 0.06, 0.06, renk);
  }
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Tek katlı camlar: A, B, C direklerinin tam içinde (direk önüne taşmaz, üst üste binmez)
  cam.dortgen([-0.75, y0 + 0.005, zF0 - 0.04], [0.75, y0 + 0.005, zF0 - 0.04], [0.61, y1 - 0.035, zF1 - 0.03], [-0.61, y1 - 0.035, zF1 - 0.03], '#1e303c', false);
  cam.dortgen([0.74, y0 + 0.015, zR0 + 0.08], [-0.74, y0 + 0.015, zR0 + 0.08], [-0.60, y1 - 0.035, zR1 + 0.05], [0.60, y1 - 0.035, zR1 + 0.05], '#1b2b36', false);
  for (const s of [1, -1]) {
    const xb = s * (x0 - 0.04), xt = s * (x1 - 0.03);
    const yb = y0 + 0.005, yt = y1 - 0.035;
    if (s > 0) {
      cam.dortgen([xb, yb, zF0 - 0.07], [xb, yb, -0.23], [xt, yt, -0.25], [xt, yt, zF1 - 0.06], '#1c2d38', false);
      cam.dortgen([xb, yb, -0.29], [xb, yb, zR0 + 0.14], [xt, yt, zR1 + 0.10], [xt, yt, -0.31], '#1c2d38', false);
    } else {
      cam.dortgen([xb, yb, -0.23], [xb, yb, zF0 - 0.07], [xt, yt, zF1 - 0.06], [xt, yt, -0.25], '#1c2d38', false);
      cam.dortgen([xb, yb, zR0 + 0.14], [xb, yb, -0.29], [xt, yt, -0.31], [xt, yt, zR1 + 0.10], '#1c2d38', false);
    }
  }

  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0.36, 1.18, -0.04],
    en: 1.46,
    yTaban: 0.38,
    yCamAlt: y0,
    yTavan: 1.42,
    zOnCamAlt: 0.90,
    zOnCamUst: 0.34,
    zArka: -1.62,
    arkaKoltukZ: -1.04,
    direksiyonR: 0.19,
    kolonEgim: 0.38,
    maxKmh: 180,
    maxRpm: 7000,
    ceketRenk: '#2f455c',
  }, sec);

  const KOYU = '#1e2126', TAMPON = '#26292e', KROM = '#d4d6dc';
  ayr.kutu(-0.84, 0.84, 0.31, 0.46, 1.84, 1.98, TAMPON);
  ayr.kutu(-0.56, 0.56, 0.34, 0.44, 1.96, 1.99, KOYU);
  ayr.kutu(-0.84, 0.84, 0.32, 0.48, -1.96, -1.82, TAMPON);
  ayr.boru([0.44, 0.32, -1.78], [0.44, 0.32, -1.99], 0.034, KROM, 8);
  ayr.boru([0, y1, zR1 + 0.14], [0, y1 + 0.22, zR1 + 0.02], 0.012, KOYU, 5);
  ayr.kutu(-0.02, 0.26, 0.96, 0.99, -1.79, -1.75, KOYU); // arka silecek
  silecekEkle(ayr, { xSol: 0.52, xSag: 0.02, yAlt: 0.92, zAlt: 0.91, boy: 0.44 });
  plakaLambasiEkle(ayr, lam, 0, 0.65, -1.87);

  ayr.kutu(-0.42, 0.42, 0.62, 0.76, 1.88, 1.93, KOYU);
  ayr.kutu(-0.38, 0.38, 0.68, 0.71, 1.92, 1.94, KROM);
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    lam.kutu(s > 0 ? 0.44 : -0.74, s > 0 ? 0.74 : -0.44, 0.63, 0.78, 1.86, 1.93, '#fff4cf', LAMBA.FAR);
    lam.kutu(s > 0 ? 0.74 : -0.83, s > 0 ? 0.83 : -0.74, 0.63, 0.77, 1.83, 1.91, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.56 : -0.72, s > 0 ? 0.72 : -0.56, 0.40, 0.46, 1.95, 1.99, '#ffe9a8', LAMBA.FAR);
    ayr.kutu(s > 0 ? 0.62 : -0.84, s > 0 ? 0.84 : -0.62, 0.64, 1.06, -1.90, -1.83, KOYU);
    lam.kutu(s > 0 ? 0.64 : -0.82, s > 0 ? 0.82 : -0.64, 0.82, 1.04, -1.915, -1.88, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 0.64 : -0.82, s > 0 ? 0.82 : -0.64, 0.73, 0.82, -1.915, -1.88, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.64 : -0.82, s > 0 ? 0.82 : -0.64, 0.65, 0.73, -1.915, -1.88, '#f2f0e8', LAMBA.GERI);
  }
  lam.kutu(-0.18, 0.18, y1 - 0.03, y1 + 0.01, zR1 - 0.17, zR1 - 0.14, '#cc0808', LAMBA.STOP); // 3. fren

  for (const s of [-1, 1]) {
    const xY = s * 0.845;
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    ayr.kutu(xY - 0.014, xY + 0.014, 0.31, 0.37, -0.82, 0.84, TAMPON);
    ayr.kutu(xY - 0.016, xY + 0.016, 0.78, 0.82, -0.22, -0.08, KOYU);
    ayr.kutu(xY - 0.016, xY + 0.016, 0.78, 0.82, -0.96, -0.82, KOYU);
    lam.kutu(xY - 0.016, xY + 0.016, 0.72, 0.76, 0.70, 0.78, '#f49a1e', sinKanal);
    disAynaEkle(ayr, { s, xKapi: 0.82, y: 0.975, yTaban: y0, z: 0.66, en: 0.13, yuk: 0.082, kalin: 0.024, kolUzun: 0.065, kapakRenk: TAMPON });
  }

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 0.40, z: 1.995, w: 0.46, h: 0.10, arka: false },
    { x: 0, y: 0.58, z: -1.905, w: 0.48, h: 0.105, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, cMesh, lMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.79, zOn: 1.22, rOn: 0.32, enOn: 0.21,
    izArka: 0.79, zArka: -1.20, rArka: 0.32, enArka: 0.21,
    kolOn: 6, mobil, sade, jantRenk: '#d0d5dd', malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.59, y: 0.70, z: 1.93 }, { x: -0.59, y: 0.70, z: 1.93 }],
    stopNoktalari: [{ x: 0.73, y: 0.93, z: -1.92 }, { x: -0.73, y: 0.93, z: -1.92 }],
  });
}

// =====================================================================
// 3. KAMYONET / PİKAP
// =====================================================================
function kamyonetKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: 0.40,
    camSaydam: 0.40,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const kabinYanProfil = [
    [0.26, 0.46], [1.04, 0.46],
    ...kemerNoktalari(1.54, 0.40, 0.48, 0.46, mobil ? 6 : 8),
    [2.04, 0.46], [2.40, 0.48], [2.43, 0.88], [2.32, 1.12],
    [1.46, 1.18], [0.26, 1.18],
  ];
  const kabinOnProfil = [[1.44, 0.48], [2.40, 0.48], [2.43, 0.88], [2.32, 1.12], [1.44, 1.18]];
  const kabinArkaDuvar = [[0.26, 0.48], [0.34, 0.48], [0.34, 1.18], [0.26, 1.18]];
  kabinliAltGovdeEkle(grup, disM, boyaSayac, { onProfil: kabinOnProfil, arkaProfil: kabinArkaDuvar, yanProfil: kabinYanProfil, genislik: 1.82, bevel: 0.035, seg: mobil ? 1 : 2, renk });

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), icAg = new Ag(), lam = new Ag();

  const x0 = 0.88, x1 = 0.78, y0 = 1.16, y1 = 1.84;
  const FL0 = [x0, y0, 1.46], FR0 = [-x0, y0, 1.46], RL0 = [x0, y0, 0.28], RR0 = [-x0, y0, 0.28];
  const FL1 = [x1, y1, 1.14], FR1 = [-x1, y1, 1.14], RL1 = [x1, y1, 0.30], RR1 = [-x1, y1, 0.30];

  gov.dortgen(FR1, FL1, RL1, RR1, renk);
  gov.kutu(-x1, x1, y1 - 0.06, y1, 0.30, 1.14, renk);
  for (const s of [1, -1]) {
    gov.dikme([s * (x0 - 0.04), y0, 1.42], [s * (x1 - 0.04), y1 - 0.02, 1.12], 0.08, 0.09, renk);
    gov.dikme([s * (x0 - 0.05), y0, 0.34], [s * (x1 - 0.05), y1 - 0.02, 0.34], 0.10, 0.14, renk);
    gov.dikme([s * (x1 - 0.03), y1 - 0.03, 1.14], [s * (x1 - 0.03), y1 - 0.03, 0.30], 0.07, 0.07, renk);
  }
  gov.kutu(-x0 + 0.02, x0 - 0.02, y0, y0 + 0.14, 0.26, 0.36, renk);

  const kasaZ0 = -2.42, kasaZ1 = 0.16, kasaY0 = 0.82, kasaY1 = 1.32, kasaX = 0.94;
  gov.kutu(-kasaX, -kasaX + 0.07, kasaY0, kasaY1, kasaZ0, kasaZ1, renk);
  gov.kutu(kasaX - 0.07, kasaX, kasaY0, kasaY1, kasaZ0, kasaZ1, renk);
  gov.kutu(-kasaX, kasaX, kasaY0, kasaY1, kasaZ0, kasaZ0 + 0.07, renk);
  gov.kutu(-kasaX, kasaX, kasaY0, kasaY1, kasaZ1 - 0.07, kasaZ1, renk);
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Tek katlı camlar: kamyonet A ve B direklerinin tam içinde
  cam.dortgen([-0.83, y0 + 0.005, 1.42], [0.83, y0 + 0.005, 1.42], [0.73, y1 - 0.04, 1.12], [-0.73, y1 - 0.04, 1.12], '#1e303c', false);
  cam.dortgen([0.78, y0 + 0.14, 0.33], [-0.78, y0 + 0.14, 0.33], [-0.70, y1 - 0.05, 0.33], [0.70, y1 - 0.05, 0.33], '#1b2b36', false);
  for (const s of [1, -1]) {
    const xb = s * (x0 - 0.04), xt = s * (x1 - 0.04);
    const yb = y0 + 0.005, yt = y1 - 0.04;
    if (s > 0) cam.dortgen([xb, yb, 1.38], [xb, yb, 0.38], [xt, yt, 0.38], [xt, yt, 1.09], '#1c2d38', false);
    else cam.dortgen([xb, yb, 0.38], [xb, yb, 1.38], [xt, yt, 1.09], [xt, yt, 0.38], '#1c2d38', false);
  }

  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0.42, 1.54, 0.54],
    en: 1.62,
    yTaban: 0.58,
    yCamAlt: y0,
    yTavan: 1.78,
    zOnCamAlt: 1.44,
    zOnCamUst: 1.14,
    zTavanArka: 0.34,
    zArka: 0.32,
    direksiyonIleri: 0.60,
    direksiyonR: 0.195,
    kolonEgim: 0.38,
    maxKmh: 140,
    maxRpm: 6000,
    ceketRenk: '#4a4339',
  }, sec);

  const SASI = '#222428', DEMIR = '#34383e', AHSAP = '#8b633d', AHSAP2 = '#755130', CUVAL = '#cdb98c', SANDIK = '#9b7444';
  for (const s of [-1, 1]) {
    ayr.kutu(s * 0.44 - 0.06, s * 0.44 + 0.06, 0.44, 0.62, -2.36, 2.38, SASI);
    ayr.kutu(s > 0 ? 0.56 : -0.94, s > 0 ? 0.94 : -0.56, 0.24, 0.68, -1.96, -1.92, '#18181a');
    ayr.kutu(s > 0 ? 0.56 : -0.94, s > 0 ? 0.94 : -0.56, 0.24, 0.56, 1.02, 1.06, '#18181a');
  }
  ayr.kutu(0.54, 0.84, 0.46, 0.72, -0.58, 0.06, '#363a40');
  silecekEkle(ayr, { xSol: 0.58, xSag: 0.02, yAlt: 1.21, zAlt: 1.45, boy: 0.48 });
  plakaLambasiEkle(ayr, lam, 0, 0.75, -2.44);

  ayr.kutu(-kasaX + 0.04, kasaX - 0.04, kasaY0 - 0.06, kasaY0 + 0.04, kasaZ0 + 0.04, kasaZ1 - 0.04, AHSAP2);
  for (let i = -3; i <= 3; i++) {
    ayr.kutu(i * 0.24 - 0.09, i * 0.24 + 0.09, kasaY0 + 0.04, kasaY0 + 0.06, kasaZ0 + 0.08, kasaZ1 - 0.08, AHSAP);
  }
  for (const s of [-1, 1]) {
    const sx = s * (kasaX - 0.035);
    ayr.kutu(sx - 0.03, sx + 0.03, kasaY1 + 0.04, kasaY1 + 0.14, kasaZ0 + 0.02, kasaZ1 - 0.02, AHSAP);
    ayr.kutu(sx - 0.03, sx + 0.03, kasaY1 + 0.20, kasaY1 + 0.30, kasaZ0 + 0.02, kasaZ1 - 0.02, AHSAP);
    for (const zD of [-2.36, -1.52, -0.68, 0.12]) ayr.kutu(sx - 0.045, sx + 0.045, kasaY0, kasaY1 + 0.32, zD - 0.03, zD + 0.03, DEMIR);
  }
  ayr.boru([-0.82, kasaY1, 0.12], [-0.82, 1.92, 0.12], 0.026, DEMIR, 6);
  ayr.boru([0.82, kasaY1, 0.12], [0.82, 1.92, 0.12], 0.026, DEMIR, 6);
  ayr.boru([-0.82, 1.92, 0.12], [0.82, 1.92, 0.12], 0.026, DEMIR, 6);
  for (const xC of [-0.42, 0, 0.42]) ayr.boru([xC, kasaY1, 0.12], [xC, 1.92, 0.12], 0.016, DEMIR, 5);

  ayr.kutu(-0.76, -0.08, kasaY0 + 0.06, kasaY0 + 0.46, -0.58, 0.02, SANDIK);
  ayr.kutu(-0.78, -0.06, kasaY0 + 0.24, kasaY0 + 0.28, -0.60, 0.04, '#5e4425');
  ayr.kutu(0.08, 0.76, kasaY0 + 0.06, kasaY0 + 0.34, -0.52, -0.02, CUVAL);
  ayr.kutu(0.12, 0.72, kasaY0 + 0.34, kasaY0 + 0.56, -0.48, -0.06, '#bfab7e');

  ayr.kutu(-0.95, 0.95, 0.42, 0.64, 2.38, 2.54, SASI);
  ayr.kutu(-0.92, 0.92, 0.44, 0.58, -2.50, -2.36, SASI);
  ayr.kutu(-0.56, 0.56, 0.74, 1.02, 2.41, 2.46, '#1a1c20');
  for (let i = 0; i < 4; i++) ayr.kutu(-0.52, 0.52, 0.77 + i * 0.065, 0.795 + i * 0.065, 2.45, 2.47, '#5a5f66');
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    lam.kutu(s > 0 ? 0.58 : -0.84, s > 0 ? 0.84 : -0.58, 0.78, 0.96, 2.41, 2.47, '#fff4cb', LAMBA.FAR);
    lam.kutu(s > 0 ? 0.84 : -0.92, s > 0 ? 0.92 : -0.84, 0.78, 0.96, 2.38, 2.45, '#f49a1e', sinKanal);
    lam.kutu(s * 0.91 - 0.015, s * 0.91 + 0.015, 0.92, 0.96, 1.08, 1.18, '#f49a1e', sinKanal);
    ayr.kutu(s > 0 ? 0.58 : -0.92, s > 0 ? 0.92 : -0.58, 0.60, 0.78, -2.48, -2.40, '#1a1c20');
    lam.kutu(s > 0 ? 0.68 : -0.82, s > 0 ? 0.82 : -0.68, 0.62, 0.76, -2.495, -2.46, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 0.82 : -0.91, s > 0 ? 0.91 : -0.82, 0.62, 0.76, -2.495, -2.46, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.59 : -0.67, s > 0 ? 0.67 : -0.59, 0.62, 0.74, -2.495, -2.46, '#f2f0e8', LAMBA.GERI);
    disAynaEkle(ayr, {
      s, xKapi: 0.88, y: 1.43, z: 1.24, en: 0.115, yuk: 0.24, kalin: 0.028, kolUzun: 0.14, ticari: true,
      ustBag: [s * 0.79, 1.52, 1.26], altBag: [s * 0.82, 1.34, 1.34], kapakRenk: SASI,
    });
    ayr.kutu(s > 0 ? 0.84 : -0.98, s > 0 ? 0.98 : -0.84, 0.42, 0.48, 0.42, 1.00, DEMIR);
  }

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 0.52, z: 2.55, w: 0.50, h: 0.11, arka: false },
    { x: 0, y: 0.68, z: -2.47, w: 0.50, h: 0.11, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, cMesh, lMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.86, zOn: 1.54, rOn: 0.39, enOn: 0.25,
    izArka: 0.86, zArka: -1.46, rArka: 0.39, enArka: 0.26,
    kolOn: 5, disli: true, mobil, sade, jantRenk: '#aeb3ba', aksCubugu: true, malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.71, y: 0.87, z: 2.47 }, { x: -0.71, y: 0.87, z: 2.47 }],
    stopNoktalari: [{ x: 0.75, y: 0.69, z: -2.50 }, { x: -0.75, y: 0.69, z: -2.50 }],
  });
}

// =====================================================================
// 4. KÖY MİNİBÜSÜ (15 koltuk, sürgülü kapı, tavan tutamakları, ≤ 10 çizim!)
// =====================================================================
function minibusKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  // icDisOrtak: true + hafif kir: 0.20 → dis+ic tek Mesh → sürgülü kapıyla birlikte hem dışta hem kabinde TAM 10 çizim!
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: 0.20,
    camSaydam: 0.34,
    icDisOrtak: true,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), lam = new Ag();
  const X = 0.99;

  const solAltProfil = [
    [-2.94, 0.44], [-1.96, 0.44],
    ...kemerNoktalari(-1.45, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [1.46, 0.44],
    ...kemerNoktalari(1.95, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [2.94, 0.44], [2.98, 0.96], [2.80, 1.20], [2.42, 1.34], [-2.94, 1.34],
  ];
  const solDuvar = profilGeo(solAltProfil, 0.09, 0.015, 1, renk);
  solDuvar.translate(X - 0.045, 0, 0);
  boyaMeshEkle(grup, solDuvar, disM, boyaSayac);

  const sagArkaProfil = [
    [-2.94, 0.44], [-1.96, 0.44],
    ...kemerNoktalari(-1.45, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [0.52, 0.44], [0.52, 1.34], [-2.94, 1.34],
  ];
  const sagArka = profilGeo(sagArkaProfil, 0.09, 0.015, 1, renk);
  sagArka.translate(-(X - 0.045), 0, 0);
  boyaMeshEkle(grup, sagArka, disM, boyaSayac);

  const sagOnProfil = [
    [1.72, 0.44],
    ...kemerNoktalari(1.95, 0.38, 0.49, 0.44, mobil ? 6 : 8),
    [2.94, 0.44], [2.98, 0.96], [2.80, 1.20], [2.42, 1.34], [1.72, 1.34],
  ];
  const sagOn = profilGeo(sagOnProfil, 0.09, 0.015, 1, renk);
  sagOn.translate(-(X - 0.045), 0, 0);
  boyaMeshEkle(grup, sagOn, disM, boyaSayac);

  const burunProfil = [[2.42, 0.44], [2.94, 0.44], [2.98, 0.96], [2.80, 1.20], [2.42, 1.34]];
  boyaMeshEkle(grup, profilGeo(burunProfil, X * 2 - 0.04, 0.03, 1, renk), disM, boyaSayac);

  gov.kutu(-X, X, 0.46, 1.34, -2.96, -2.86, renk);
  gov.kutu(-X + 0.04, X - 0.04, 2.24, 2.40, -2.92, 1.86, renk);
  gov.kutu(-X + 0.10, X - 0.10, 2.38, 2.45, -2.84, 1.78, renk);
  gov.kutu(-X, -X + 0.09, 2.12, 2.36, -2.92, 1.88, renk);
  gov.kutu(X - 0.09, X, 2.12, 2.36, -2.92, 1.88, renk);
  gov.kutu(-X + 0.04, X - 0.04, 2.14, 2.36, -2.96, -2.86, renk);
  for (const s of [1, -1]) {
    gov.dikme([s * (X - 0.05), 1.32, 2.42], [s * (X - 0.08), 2.26, 1.88], 0.08, 0.09, renk);
    const zs = s > 0 ? [1.68, 0.84, -0.18, -1.22, -2.26, -2.88] : [1.72, 0.52, -0.18, -1.22, -2.26, -2.88];
    for (const z of zs) gov.dikme([s * (X - 0.05), 1.32, z], [s * (X - 0.05), 2.20, z], 0.08, 0.09, renk);
  }
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Tek katlı camlar: minibüs A direği eğimini izler, dış/iç yüzeyin arasında temiz oturur
  cam.dortgen([-0.93, 1.34, 2.42], [0.93, 1.34, 2.42], [0.90, 2.24, 1.89], [-0.90, 2.24, 1.89], '#20323e', false);
  cam.dortgen([0.88, 1.35, -2.91], [-0.88, 1.35, -2.91], [-0.88, 2.15, -2.91], [0.88, 2.15, -2.91], '#1b2b36', false);
  // Sol ön (A→B direği eğimli) ve sol arka yan cam
  cam.dortgen([X - 0.05, 1.34, 2.38], [X - 0.05, 1.34, 1.70], [X - 0.05, 2.15, 1.70], [X - 0.08, 2.15, 1.90], '#1d2f3b', false);
  cam.dortgen([X - 0.05, 1.34, 1.66], [X - 0.05, 1.34, -2.86], [X - 0.05, 2.15, -2.86], [X - 0.05, 2.15, 1.66], '#1d2f3b', false);
  // Sağ ön (A→kapı direği eğimli) ve sağ arka yan cam
  cam.dortgen([-(X - 0.05), 1.34, 1.74], [-(X - 0.05), 1.34, 2.38], [-(X - 0.08), 2.15, 1.90], [-(X - 0.05), 2.15, 1.74], '#1d2f3b', false);
  cam.dortgen([-(X - 0.05), 1.34, -2.86], [-(X - 0.05), 1.34, 0.50], [-(X - 0.05), 2.15, 0.50], [-(X - 0.05), 2.15, -2.86], '#1d2f3b', false);

  // Ergonomik minibüs kokpiti: göz (0.52, 1.88, 1.52), Ø 0.45 m direksiyon 0.62 m önde ve 0.33 m aşağıda + tavan tutamakları!
  const icSon = aracIciKur(grup, korunan, ayr, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0.52, 1.88, 1.52],
    en: 1.78,
    yTaban: 0.64,
    yCamAlt: 1.34,
    yTavan: 2.22,
    zOnCamAlt: 2.40,
    zOnCamUst: 1.92,
    zTavanArka: -2.84,
    zArka: -2.84,
    direksiyonIleri: 0.62,
    direksiyonAsagi: 0.33,
    kadranAsagi: 0.24,
    direksiyonR: 0.225,
    kolonEgim: 0.40,
    maxKmh: 140,
    maxRpm: 6000,
    tutamaklar: true,
    koltuklarDisarda: true,
    ceketRenk: '#2d3f54',
  }, sec);

  // Minibüs biniş basamağı + sürücü/ön koltuk + 15 yolcu koltuğu (dışarıdan net görünür!)
  const KOLTUK1 = '#384c6b', KOLTUK2 = '#4a6185', BASLIK = '#c7c1b4';
  const SERIT = '#b8322a', KOYU = '#23262b', TAMPON = '#2d3036', DEMIR = '#474b52';

  ayr.kutu(-0.96, -0.58, 0.40, 0.47, 0.54, 1.70, '#3a3e44');
  const koltukCiz = (x, z, c, baslik = true) => {
    ayr.kutu(x - 0.19, x + 0.19, 0.64, 0.96, z - 0.12, z + 0.12, '#2a2d33');
    ayr.kutu(x - 0.20, x + 0.20, 0.96, 1.07, z - 0.19, z + 0.22, c);
    ayr.kutu(x - 0.20, x + 0.20, 1.06, 1.62, z - 0.25, z - 0.16, c);
    if (baslik) ayr.kutu(x - 0.12, x + 0.12, 1.62, 1.74, z - 0.24, z - 0.17, BASLIK);
  };
  // Sürücü koltuğu (sırt z = 1.36 → gözün 16 cm arkasında!) ve ön yardımcı
  koltukCiz(0.52, 1.56, '#363b45', false);
  koltukCiz(-0.48, 1.56, '#363b45', true);

  const koltuklar = [];
  const siralar = [
    [1.04, [0.62, 0.18]],
    [0.26, [0.62, 0.18, -0.62]],
    [-0.52, [0.62, 0.18, -0.62]],
    [-1.30, [0.62, 0.18, -0.62]],
    [-2.12, [0.64, 0.21, -0.21, -0.64]],
  ];
  for (const [z, xs] of siralar) {
    for (const x of xs) {
      koltukCiz(x, z, (koltuklar.length & 1) ? KOLTUK2 : KOLTUK1);
      koltuklar.push({ x, y: 1.07, z });
    }
  }

  for (const s of [1, -1]) {
    const sx = s * (X + 0.008);
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    if (s > 0) {
      ayr.kutu(sx - 0.006, sx + 0.006, 1.02, 1.14, -2.90, 2.55, SERIT);
      ayr.kutu(sx - 0.006, sx + 0.006, 1.18, 1.21, -2.90, 2.45, SERIT);
    } else {
      ayr.kutu(sx - 0.006, sx + 0.006, 1.02, 1.14, -2.90, 0.50, SERIT);
      ayr.kutu(sx - 0.006, sx + 0.006, 1.02, 1.14, 1.74, 2.55, SERIT);
      ayr.kutu(sx - 0.016, sx + 0.004, 1.26, 1.31, -0.95, 0.54, KOYU);
    }
    lam.kutu(sx - 0.014, sx + 0.014, 0.90, 0.95, 2.30, 2.40, '#f49a1e', sinKanal);
    disAynaEkle(ayr, {
      s, xKapi: X, y: 1.66, z: 2.24, en: 0.115, yuk: 0.28, kalin: 0.028, kolUzun: 0.14, ticari: true,
      ustBag: [s * 0.93, 1.76, 2.17], altBag: [s * 0.94, 1.56, 2.28], kapakRenk: KOYU,
    });
  }
  silecekEkle(ayr, { xSol: 0.66, xSag: 0.04, yAlt: 1.39, zAlt: 2.41, boy: 0.56 });
  plakaLambasiEkle(ayr, lam, 0, 0.80, -2.97);

  ayr.kutu(-1.02, 1.02, 0.36, 0.59, 2.90, 3.09, TAMPON);
  ayr.kutu(-1.02, 1.02, 0.36, 0.60, -3.06, -2.90, TAMPON);
  ayr.kutu(-0.62, 0.62, 0.66, 0.94, 2.97, 3.02, KOYU);
  for (let i = 0; i < 4; i++) ayr.kutu(-0.58, 0.58, 0.69 + i * 0.065, 0.715 + i * 0.065, 3.01, 3.03, '#686c72');
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    lam.kutu(s > 0 ? 0.58 : -0.92, s > 0 ? 0.92 : -0.58, 0.84, 1.00, 2.97, 3.03, '#fff4cf', LAMBA.FAR);
    lam.kutu(s > 0 ? 0.92 : -1.00, s > 0 ? 1.00 : -0.92, 0.84, 1.00, 2.94, 3.02, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.74 : -0.96, s > 0 ? 0.96 : -0.74, 0.86, 1.28, -3.00, -2.95, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 0.74 : -0.96, s > 0 ? 0.96 : -0.74, 0.74, 0.86, -3.00, -2.95, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.74 : -0.96, s > 0 ? 0.96 : -0.74, 0.62, 0.74, -3.00, -2.95, '#f2f0e6', LAMBA.GERI);
  }
  for (const s of [-1, 1]) {
    ayr.kutu(s * 0.82 - 0.025, s * 0.82 + 0.025, 2.55, 2.60, -2.55, 1.35, DEMIR);
    for (const z of [-2.45, -1.45, -0.45, 0.55, 1.30]) ayr.kutu(s * 0.82 - 0.02, s * 0.82 + 0.02, 2.38, 2.56, z - 0.02, z + 0.02, DEMIR);
  }
  for (const z of [-2.2, -1.2, -0.2, 0.8]) ayr.kutu(-0.82, 0.82, 2.52, 2.55, z - 0.02, z + 0.02, DEMIR);
  ayr.kutu(-0.56, 0.16, 2.56, 2.92, -0.55, 0.06, '#8b6842');
  ayr.kutu(0.14, 0.72, 2.56, 2.82, -2.10, -1.52, '#d0be92');
  ayr.kutu(-0.68, -0.06, 2.56, 2.82, -1.96, -1.36, '#c4b184');
  ayr.ekle(new THREE.CylinderGeometry(0.12, 0.12, 1.46, mobil ? 6 : 8).rotateZ(Math.PI / 2).translate(0, 2.68, 0.72), '#8e2d28');

  // Hareketli sağ sürgülü kapı
  const kapiAg = new Ag();
  const kx = -(X + 0.016);
  const kapiGovdeC = C(renk);
  kapiAg.kutu(kx - 0.04, kx + 0.01, 0.46, 1.35, 0.52, 1.72, kapiGovdeC);
  kapiAg.kutu(kx - 0.045, kx - 0.036, 1.02, 1.14, 0.52, 1.72, SERIT);
  kapiAg.kutu(kx - 0.04, kx + 0.01, 2.08, 2.18, 0.52, 1.72, kapiGovdeC);
  kapiAg.kutu(kx - 0.04, kx + 0.01, 1.35, 2.12, 0.52, 0.62, kapiGovdeC);
  kapiAg.kutu(kx - 0.04, kx + 0.01, 1.35, 2.12, 1.62, 1.72, kapiGovdeC);
  kapiAg.kutu(kx - 0.055, kx - 0.035, 1.20, 1.26, 1.50, 1.66, KOYU);
  const kapiMesh = new THREE.Mesh(kapiAg.geometri(true), disM);
  kapiMesh.castShadow = !mobil || !sade; kapiMesh.receiveShadow = true;
  if (!sade) korunan.add(kapiMesh);

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 0.48, z: 3.095, w: 0.52, h: 0.11, arka: false },
    { x: 0, y: 0.72, z: -3.01, w: 0.52, h: 0.11, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, cMesh, lMesh, kapiMesh);

  // Opsiyonel oturan yolcular (0 yolcuda visible = false → 0 çizim!)
  let yolcuIM = null;
  if (!sade) {
    const yAg = new Ag();
    yAg.kutu(-0.18, 0.18, 0.02, 0.54, -0.14, 0.08, '#46546a');
    yAg.ekle(new THREE.IcosahedronGeometry(0.11, 1).translate(0, 0.68, -0.02), '#c99a7a');
    yolcuIM = new THREE.InstancedMesh(yAg.geometri(true), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }), koltuklar.length);
    const _o = new THREE.Object3D();
    koltuklar.forEach((k, i) => { _o.position.set(k.x, k.y, k.z); _o.updateMatrix(); yolcuIM.setMatrixAt(i, _o.matrix); });
    yolcuIM.count = 0; yolcuIM.visible = false; yolcuIM.frustumCulled = false;
    grup.add(yolcuIM);
  }

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.89, zOn: 1.95, rOn: 0.36, enOn: 0.24,
    izArka: 0.89, zArka: -1.45, rArka: 0.36, enArka: 0.25,
    kolOn: 5, disli: true, mobil, sade, jantRenk: '#c2c5ca', malzemeFn: ozelM,
  });

  const kapOnce = kapiGovdeC.clone();
  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.75, y: 0.92, z: 3.03 }, { x: -0.75, y: 0.92, z: 3.03 }],
    stopNoktalari: [{ x: 0.85, y: 1.07, z: -3.00 }, { x: -0.85, y: 1.07, z: -3.00 }],
    ekRenk(yeni) {
      if (sade || !kapiMesh.parent) return;
      const colAttr = kapiMesh.geometry.attributes.color, arr = colAttr.array;
      for (let i = 0; i < arr.length; i += 3) {
        if (Math.abs(arr[i] - kapOnce.r) + Math.abs(arr[i + 1] - kapOnce.g) + Math.abs(arr[i + 2] - kapOnce.b) < 0.02) {
          arr[i] = yeni.r; arr[i + 1] = yeni.g; arr[i + 2] = yeni.b;
        }
      }
      colAttr.needsUpdate = true;
      kapOnce.copy(yeni);
    },
    ek: {
      koltuklar,
      kapi: { x: -1.55, z: 1.12 },
      R: 0.36,
      kapiAc(t) {
        if (sade) return;
        const u = Math.max(0, Math.min(1, t));
        kapiMesh.position.set(-0.08 * Math.min(1, u * 4), 0, -1.18 * u);
      },
      yolcuAyarla(n) {
        if (!yolcuIM) return;
        const c = Math.max(0, Math.min(koltuklar.length, Math.floor(n || 0)));
        yolcuIM.count = c;
        yolcuIM.visible = c > 0;
      },
    },
  });
}

// =====================================================================
// 5. TRAKTÖR (açık kabin + ROPS + isteğe bağlı saman yüklü römork)
// =====================================================================
function traktorRomorkGeometri(mobil) {
  const DOKUM = '#292c30';
  const romAg = new Ag();
  const BALYA = '#d5b254', BALYA2 = '#c4a046';
  romAg.boru([0, 0.58, -1.80], [0, 0.62, -2.50], 0.042, DOKUM, 6);
  romAg.boru([0, 0.62, -2.35], [0.68, 0.72, -2.65], 0.034, DOKUM, 5);
  romAg.boru([0, 0.62, -2.35], [-0.68, 0.72, -2.65], 0.034, DOKUM, 5);
  romAg.kutu(-0.88, 0.88, 0.70, 0.82, -4.92, -2.48, '#383c42');
  romAg.kutu(-0.92, -0.85, 0.82, 1.46, -4.94, -2.46, '#7a5a38');
  romAg.kutu(0.85, 0.92, 0.82, 1.46, -4.94, -2.46, '#7a5a38');
  romAg.kutu(-0.92, 0.92, 0.82, 1.46, -2.53, -2.46, '#7a5a38');
  romAg.kutu(-0.92, 0.92, 0.82, 1.46, -4.94, -4.87, '#7a5a38');
  romAg.kutu(-0.78, -0.04, 0.84, 1.38, -3.55, -2.60, BALYA);
  romAg.kutu(0.04, 0.78, 0.84, 1.38, -3.55, -2.60, BALYA2);
  romAg.kutu(-0.78, -0.04, 0.84, 1.38, -4.75, -3.68, BALYA2);
  romAg.kutu(0.04, 0.78, 0.84, 1.38, -4.75, -3.68, BALYA);
  romAg.kutu(-0.56, 0.56, 1.38, 1.84, -4.35, -3.00, '#dec064');
  for (const s of [-1, 1]) romAg.kutu(s * 0.70 - 0.10, s * 0.70 + 0.10, 0.86, 1.02, -4.96, -4.92, '#d8241a');
  const rtAg = new Ag();
  tekerGeometrisiEkle(rtAg, { cx: 0.88, r: 0.38, en: 0.24, jantR: 0.22, kol: 5, disli: true, sol: true, mobil, jantRenk: '#c8c4b6' });
  tekerGeometrisiEkle(rtAg, { cx: -0.88, r: 0.38, en: 0.24, jantR: 0.22, kol: 5, disli: true, sol: false, mobil, jantRenk: '#c8c4b6' });
  for (let i = 0; i < rtAg.P.length; i += 3) {
    romAg.P.push(rtAg.P[i], rtAg.P[i + 1] + 0.38, rtAg.P[i + 2] - 3.72);
    romAg.N.push(rtAg.N[i], rtAg.N[i + 1], rtAg.N[i + 2]);
    romAg.C.push(rtAg.C[i], rtAg.C[i + 1], rtAg.C[i + 2]);
  }
  return romAg;
}
function traktorKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const romorkBas = !!sec.romork;
  const { grup, disM, icM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: 0.54,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const gov = new Ag(), ayr = new Ag(), icAg = new Ag(), lam = new Ag();

  const kaputProfil = [[0.20, 0.96], [1.74, 0.96], [1.80, 1.08], [1.76, 1.50], [1.62, 1.58], [0.22, 1.54]];
  boyaMeshEkle(grup, profilGeo(kaputProfil, 0.72, 0.04, mobil ? 1 : 2, renk), disM, boyaSayac);

  const camurlukProfil = [
    [-1.72, 1.04], [-1.52, 1.48], [-1.18, 1.66], [-0.72, 1.66], [-0.42, 1.44], [-0.30, 1.12],
    [-0.42, 1.06], [-0.52, 1.36], [-0.78, 1.55], [-1.14, 1.55], [-1.42, 1.40], [-1.58, 1.00],
  ];
  for (const s of [-1, 1]) {
    const cg = profilGeo(camurlukProfil, 0.46, 0.015, 1, renk);
    cg.translate(s * 0.79, 0, 0);
    boyaMeshEkle(grup, cg, disM, boyaSayac);
  }
  gov.kutu(-0.62, 0.62, 2.30, 2.38, -1.44, -0.46, renk);
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Açık kabin traktör ergonomisi: göz (0, 1.98, -0.76), Ø 0.45 m büyük direksiyon + 25° kolon + metal gösterge konsolu!
  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0, 1.98, -0.76],
    en: 1.05,
    yTaban: 0.88,
    direksiyonIleri: 0.62,
    direksiyonAsagi: 0.32,
    kadranAsagi: 0.24,
    direksiyonR: 0.225,
    kolonEgim: 0.44,
    maxKmh: 60,
    maxRpm: 3000,
    acikKabin: true,
    tekKoltuk: true,
    ceketRenk: '#3f4d3b',
  }, sec);

  const DOKUM = '#292c30', KOYU = '#1c1e22', KROM = '#c6c9ce', ROPS = '#202226';
  ayr.kutu(-0.26, 0.26, 0.56, 1.04, -1.16, 1.68, DOKUM);
  ayr.kutu(-0.42, 0.42, 0.66, 0.94, -1.24, -0.64, DOKUM);
  ayr.kutu(-0.76, 0.76, 0.36, 0.48, 1.12, 1.28, DOKUM);
  for (let i = -2; i <= 2; i++) ayr.kutu(i * 0.11 - 0.04, i * 0.11 + 0.04, 0.56, 0.96, 1.76, 2.02, '#35383e');
  ayr.kutu(-0.28, 0.28, 1.02, 1.48, 1.77, 1.82, KOYU);
  for (let i = 0; i < 6; i++) ayr.kutu(-0.24, 0.24, 1.06 + i * 0.07, 1.085 + i * 0.07, 1.81, 1.835, '#595e66');
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) ayr.kutu(s * 0.355 - 0.01, s * 0.355 + 0.01, 1.08 + i * 0.075, 1.11 + i * 0.075, 0.74, 1.42, KOYU);
  }
  ayr.boru([0.36, 1.18, 1.05], [0.46, 1.24, 1.05], 0.04, KOYU, 6);
  ayr.boru([0.46, 1.22, 1.05], [0.46, 1.76, 1.05], 0.062, '#2d2826', 8);
  ayr.boru([0.46, 1.76, 1.05], [0.46, 2.34, 1.05], 0.036, KOYU, 8);
  ayr.boru([0.46, 2.34, 1.05], [0.51, 2.42, 1.02], 0.036, KOYU, 6);
  ayr.boru([-0.34, 1.46, 1.38], [-0.34, 1.88, 1.38], 0.032, KOYU, 6);
  ayr.ekle(new THREE.CylinderGeometry(0.085, 0.075, 0.14, 10).translate(-0.34, 1.94, 1.38), '#3b3e44');

  ayr.kutu(-0.56, 0.56, 0.84, 0.90, -0.96, 0.24, DOKUM);
  ayr.boru([0.16, 0.90, -0.04], [0.22, 1.32, -0.14], 0.015, KROM, 5);
  ayr.boru([-0.16, 0.90, -0.08], [-0.20, 1.24, -0.18], 0.015, KROM, 5);

  for (const s of [-1, 1]) {
    ayr.boru([s * 0.54, 1.02, -1.24], [s * 0.54, 2.30, -1.24], 0.04, ROPS, 6);
    ayr.boru([s * 0.54, 2.30, -1.24], [s * 0.54, 2.30, -0.52], 0.032, ROPS, 6);
    ayr.boru([s * 0.54, 1.54, -1.24], [s * 0.54, 2.26, -0.60], 0.024, ROPS, 5);
    // Dış traktör aynaları (ROPS direğinden uzanan ince boru kol + ince 2,4 cm ayna kabuğu)
    ayr.boru([s * 0.54, 1.90, -0.66], [s * 0.77, 1.90, -0.24], 0.012, KOYU, 5);
    disAynaEkle(ayr, { s, xKapi: 0.72, y: 1.90, z: -0.24, en: 0.10, yuk: 0.20, kalin: 0.024, kolUzun: 0, sapsiz: true, kapakRenk: KOYU });
  }
  ayr.boru([-0.54, 2.30, -1.24], [0.54, 2.30, -1.24], 0.04, ROPS, 6);
  for (const s of [-1, 1]) {
    ayr.boru([s * 0.34, 0.64, -1.10], [s * 0.40, 0.56, -1.78], 0.032, DOKUM, 6);
    ayr.boru([s * 0.36, 0.98, -1.18], [s * 0.39, 0.58, -1.56], 0.022, KROM, 5);
  }
  ayr.kutu(-0.12, 0.12, 0.54, 0.62, -1.84, -1.16, DOKUM);
  plakaLambasiEkle(ayr, lam, 0, 1.57, -1.28);

  // Farlar, arka çamurluk stopları, sinyaller, arka çalışma/geri lambası, tepe sarı ikaz lambası
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    ayr.boru([s * 0.34, 1.22, 1.56], [s * 0.54, 1.22, 1.58], 0.02, KOYU, 5);
    ayr.ekle(new THREE.CylinderGeometry(0.095, 0.08, 0.14, 10).rotateX(Math.PI / 2).translate(s * 0.58, 1.22, 1.58), KOYU);
    lam.ekle(new THREE.CylinderGeometry(0.082, 0.082, 0.03, 10).rotateX(Math.PI / 2).translate(s * 0.58, 1.22, 1.655), '#fff4c8', null, LAMBA.FAR);
    // Çamurluk ön/arka sinyal + stop
    ayr.kutu(s * 0.80 - 0.12, s * 0.80 + 0.12, 1.46, 1.58, -1.60, -1.52, KOYU);
    lam.kutu(s * 0.80 - 0.10, s * 0.80 + 0.01, 1.48, 1.56, -1.615, -1.58, '#cc0808', LAMBA.STOP);
    lam.kutu(s * 0.80 + 0.01, s * 0.80 + 0.10, 1.48, 1.56, -1.615, -1.58, '#f49a1e', sinKanal);
    lam.kutu(s * 0.80 - 0.06, s * 0.80 + 0.06, 1.58, 1.65, -0.44, -0.38, '#f49a1e', sinKanal); // ön çamurluk sinyali
  }
  lam.kutu(-0.14, -0.02, 1.58, 1.66, -1.32, -1.26, '#f4f2ea', LAMBA.GERI); // arka çalışma/geri lambası
  ayr.ekle(new THREE.CylinderGeometry(0.05, 0.055, 0.06, 8).translate(0, 2.41, -1.24), KOYU);
  lam.ekle(new THREE.CylinderGeometry(0.055, 0.06, 0.11, 8).translate(0, 2.49, -1.24), '#ff9c18', null, LAMBA.PLAKA);

  let romMesh = null;
  if (!sade || romorkBas) {
    const romAg = traktorRomorkGeometri(mobil);
    if (sade) {
      for (let i = 0; i < romAg.P.length; i += 3) {
        ayr.P.push(romAg.P[i], romAg.P[i + 1], romAg.P[i + 2]);
        ayr.N.push(romAg.N[i], romAg.N[i + 1], romAg.N[i + 2]);
        ayr.C.push(romAg.C[i], romAg.C[i + 1], romAg.C[i + 2]);
        ayr.U.push(0, 0);
      }
    } else {
      romMesh = new THREE.Mesh(romAg.geometri(true), disM);
      romMesh.castShadow = true; romMesh.receiveShadow = true;
      romMesh.visible = romorkBas;
      korunan.add(romMesh);
    }
  }

  const plakaMesh = plakaEkle(grup, ayr, [{ x: 0, y: 1.50, z: -1.30, w: 0.44, h: 0.10, arka: true }], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, lMesh);
  if (romMesh) grup.add(romMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.74, zOn: 1.20, rOn: 0.38, enOn: 0.21, jantROn: 0.22,
    izArka: 0.79, zArka: -0.95, rArka: 0.74, enArka: 0.42, jantRArka: 0.42,
    kolOn: 5, kolArka: 6, disli: true, traktor: true, mobil, sade, jantRenk: '#dcd6c4', aksCubugu: true, malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.58, y: 1.22, z: 1.66 }, { x: -0.58, y: 1.22, z: 1.66 }],
    stopNoktalari: [{ x: 0.80, y: 1.52, z: -1.62 }, { x: -0.80, y: 1.52, z: -1.62 }],
    ek: {
      romorkAyarla(acik) { if (romMesh) romMesh.visible = !!acik; },
      romorkAcikMi() { return !!romMesh?.visible; },
    },
  });
}

// =====================================================================
// 6. PANELVAN
// =====================================================================
function panelvanKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: 0.26,
    camSaydam: 0.40,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const kargoProfil = [
    [-2.54, 0.42], [-1.86, 0.42],
    ...kemerNoktalari(-1.38, 0.36, 0.45, 0.42, mobil ? 6 : 8),
    [0.82, 0.42], [0.82, 2.28], [-2.42, 2.28], [-2.54, 2.16],
  ];
  boyaMeshEkle(grup, profilGeo(kargoProfil, 1.92, 0.045, mobil ? 1 : 2, renk), disM, boyaSayac);

  const onYanProfil = [
    [0.80, 0.42], [1.28, 0.42],
    ...kemerNoktalari(1.77, 0.36, 0.45, 0.42, mobil ? 6 : 8),
    [2.24, 0.42], [2.50, 0.46], [2.53, 0.90], [2.36, 1.16], [1.86, 1.30], [0.80, 1.30],
  ];
  const onBurunProfil = [[1.86, 0.44], [2.50, 0.46], [2.53, 0.90], [2.36, 1.16], [1.86, 1.30]];
  kabinliAltGovdeEkle(grup, disM, boyaSayac, { onProfil: onBurunProfil, yanProfil: onYanProfil, genislik: 1.92, bevel: 0.035, seg: mobil ? 1 : 2, renk });

  const gov = new Ag(), cam = new Ag(), ayr = new Ag(), icAg = new Ag(), lam = new Ag();
  const X = 0.96;
  gov.kutu(-X + 0.06, X - 0.06, 2.12, 2.28, 0.80, 1.46, renk);
  gov.kutu(-X + 0.14, X - 0.14, 2.26, 2.34, -2.38, 1.36, renk);
  for (const s of [-1, 1]) {
    gov.dikme([s * (X - 0.06), 1.28, 1.88], [s * (X - 0.10), 2.18, 1.42], 0.08, 0.09, renk);
    gov.dikme([s * (X - 0.08), 2.14, 1.42], [s * (X - 0.06), 2.18, 0.82], 0.08, 0.08, renk);
  }
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Tek katlı camlar: panelvan A direği eğimini izler, kapı ve tavan çerçevesi içinde oturur
  cam.dortgen([-0.89, 1.30, 1.88], [0.89, 1.30, 1.88], [0.85, 2.14, 1.43], [-0.85, 2.14, 1.43], '#1f323e', false);
  for (const s of [1, -1]) {
    const xb = s * (X - 0.06), xtF = s * (X - 0.10), xtR = s * (X - 0.06);
    if (s > 0) cam.dortgen([xb, 1.30, 1.84], [xb, 1.30, 0.84], [xtR, 2.13, 0.84], [xtF, 2.13, 1.44], '#1c2e39', false);
    else cam.dortgen([xb, 1.30, 0.84], [xb, 1.30, 1.84], [xtF, 2.13, 1.44], [xtR, 2.13, 0.84], '#1c2e39', false);
  }

  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0.44, 1.76, 1.00],
    en: 1.72,
    yTaban: 0.58,
    yCamAlt: 1.30,
    yTavan: 2.12,
    zOnCamAlt: 1.86,
    zOnCamUst: 1.44,
    zTavanArka: 0.84,
    zArka: 0.82,
    direksiyonIleri: 0.60,
    direksiyonAsagi: 0.32,
    kadranAsagi: 0.23,
    direksiyonR: 0.20,
    kolonEgim: 0.39,
    maxKmh: 160,
    maxRpm: 6000,
    ceketRenk: '#2c3d52',
  }, sec);

  const KOYU = '#212429', TAMPON = '#2a2d33', GRI = '#595d64';
  ayr.kutu(-0.99, 0.99, 0.36, 0.62, 2.44, 2.62, TAMPON);
  ayr.kutu(-0.99, 0.99, 0.36, 0.62, -2.64, -2.48, TAMPON);
  ayr.kutu(-0.74, 0.74, 0.34, 0.42, -2.74, -2.60, '#3a3e44');
  silecekEkle(ayr, { xSol: 0.62, xSag: 0.04, yAlt: 1.34, zAlt: 1.87, boy: 0.54 });
  plakaLambasiEkle(ayr, lam, -0.36, 1.03, -2.56);

  for (const s of [-1, 1]) {
    const sx = s * (X + 0.01);
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    ayr.kutu(sx - 0.02, sx + 0.02, 0.46, 0.72, -0.84, 1.24, TAMPON);
    ayr.kutu(sx - 0.02, sx + 0.02, 0.46, 0.72, -2.48, -1.90, TAMPON);
    ayr.kutu(sx - 0.01, sx + 0.01, 1.30, 1.34, -2.42, 0.78, '#b6b8bc');
    ayr.kutu(sx - 0.01, sx + 0.01, 1.98, 2.02, -2.42, 0.78, '#b6b8bc');
    ayr.kutu(sx - 0.024, sx + 0.024, 1.16, 1.22, 0.96, 1.12, KOYU);
    lam.kutu(sx - 0.018, sx + 0.018, 0.94, 0.99, 1.96, 2.06, '#f49a1e', sinKanal);
    if (s < 0) {
      ayr.kutu(sx - 0.024, sx + 0.008, 1.24, 1.29, -1.56, -0.18, KOYU);
      ayr.kutu(sx - 0.012, sx + 0.012, 0.48, 2.06, -0.18, -0.15, KOYU);
      ayr.kutu(sx - 0.012, sx + 0.012, 0.48, 2.06, 0.78, 0.81, KOYU);
      ayr.kutu(sx - 0.026, sx + 0.01, 1.16, 1.22, 0.56, 0.72, KOYU);
    }
    disAynaEkle(ayr, {
      s, xKapi: X, y: 1.52, z: 1.72, en: 0.115, yuk: 0.28, kalin: 0.028, kolUzun: 0.14, ticari: true,
      ustBag: [s * 0.885, 1.62, 1.71], altBag: [s * 0.895, 1.42, 1.81], kapakRenk: KOYU,
    });
  }

  ayr.kutu(-0.014, 0.014, 0.62, 2.16, -2.575, -2.53, KOYU);
  ayr.kutu(-0.84, 0.84, 2.14, 2.17, -2.575, -2.53, KOYU);
  ayr.kutu(0.08, 0.22, 1.16, 1.24, -2.59, -2.54, KOYU);
  for (const s of [-1, 1]) {
    for (const yh of [0.92, 1.88]) ayr.kutu(s * 0.88 - 0.04, s * 0.88 + 0.04, yh - 0.04, yh + 0.04, -2.595, -2.53, KOYU);
  }

  ayr.kutu(-0.56, 0.56, 0.68, 0.98, 2.49, 2.55, KOYU);
  for (let i = 0; i < 4; i++) ayr.kutu(-0.52, 0.52, 0.72 + i * 0.068, 0.745 + i * 0.068, 2.54, 2.565, GRI);
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    lam.kutu(s > 0 ? 0.58 : -0.88, s > 0 ? 0.88 : -0.58, 0.78, 0.98, 2.49, 2.55, '#fff4cf', LAMBA.FAR);
    lam.kutu(s > 0 ? 0.88 : -0.96, s > 0 ? 0.96 : -0.88, 0.78, 0.98, 2.44, 2.53, '#f49a1e', sinKanal);
    ayr.kutu(s > 0 ? 0.76 : -0.96, s > 0 ? 0.96 : -0.76, 0.72, 1.48, -2.58, -2.52, KOYU);
    lam.kutu(s > 0 ? 0.78 : -0.94, s > 0 ? 0.94 : -0.78, 0.94, 1.44, -2.595, -2.56, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 0.78 : -0.94, s > 0 ? 0.94 : -0.78, 0.82, 0.94, -2.595, -2.56, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.78 : -0.94, s > 0 ? 0.94 : -0.78, 0.74, 0.82, -2.595, -2.56, '#f2f0e8', LAMBA.GERI);
  }
  lam.kutu(-0.18, 0.18, 2.20, 2.26, -2.565, -2.52, '#e2261c', LAMBA.STOP);

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 0.49, z: 2.63, w: 0.50, h: 0.11, arka: false },
    { x: -0.36, y: 0.96, z: -2.585, w: 0.48, h: 0.105, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, cMesh, lMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 0.87, zOn: 1.77, rOn: 0.35, enOn: 0.23,
    izArka: 0.87, zArka: -1.38, rArka: 0.35, enArka: 0.23,
    kolOn: 5, disli: true, mobil, sade, jantRenk: '#bdc2c8', malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.73, y: 0.88, z: 2.55 }, { x: -0.73, y: 0.88, z: 2.55 }],
    stopNoktalari: [{ x: 0.86, y: 1.19, z: -2.60 }, { x: -0.86, y: 1.19, z: -2.60 }],
  });
}

// =====================================================================
// 8. BİÇERDÖVER (geniş kesim tablası, döner makara, tahıl tankı, açılır boşaltma borusu, panoramik kabin)
// =====================================================================
function bicerdoverKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: 0.48,
    camSaydam: 0.32,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const gov = new Ag(), ayr = new Ag(), icAg = new Ag(), cam = new Ag(), lam = new Ag();
  const KOYU = '#23262c', DOKUM = '#2d3138', GRI = '#5c616a', SARI = '#e6b428', KREM = '#ded9c8', KIRMIZI = '#c23426';

  // Ana biçerdöver gövdesi (boyanabilir) + eğimli arka saman kıyıcı + üst tahıl tankı duvarları
  const govProfil = [
    [-2.70, 1.15], [-2.52, 0.88], [1.45, 0.88], [1.62, 1.38], [1.62, 2.02],
    [1.06, 2.02], [1.06, 2.66], [-2.05, 2.66], [-2.68, 2.24],
  ];
  boyaMeshEkle(grup, profilGeo(govProfil, 2.36, 0.04, 1, renk), disM, boyaSayac);

  // Üst tahıl tankı (açık hazne duvarları: x = ±1.06, z = -1.55..+0.88, y = 2.66..3.22)
  gov.kutu(-1.08, 1.08, 2.64, 3.22, 0.82, 0.90, renk);
  gov.kutu(-1.08, 1.08, 2.64, 3.22, -1.58, -1.50, renk);
  gov.kutu(-1.08, -1.00, 2.64, 3.22, -1.58, 0.90, renk);
  gov.kutu(1.00, 1.08, 2.64, 3.22, -1.58, 0.90, renk);
  // Panoramik yüksek kabin tabanı, tavanı ve direkleri (x = ±0.78, z = 1.04..2.24, y = 1.94..3.38)
  gov.kutu(-0.80, 0.80, 1.92, 2.38, 1.02, 2.24, renk);
  gov.kutu(-0.84, 0.84, 3.26, 3.40, 0.96, 2.28, renk);
  for (const s of [-1, 1]) {
    gov.dikme([s * 0.74, 2.36, 2.18], [s * 0.74, 3.28, 2.04], 0.075, 0.08, renk); // A sütunu
    gov.dikme([s * 0.74, 2.36, 1.08], [s * 0.74, 3.28, 1.08], 0.08, 0.08, renk);  // B sütunu
  }
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Tek katlı kabin camları (direklerin tam içinde)
  cam.dortgen([-0.71, 2.38, 2.17], [0.71, 2.38, 2.17], [0.71, 3.25, 2.04], [-0.71, 3.25, 2.04], '#1e303c', false);
  cam.dortgen([0.74, 2.38, 2.14], [0.74, 2.38, 1.11], [0.74, 3.24, 1.11], [0.74, 3.24, 2.04], '#1c2d38', false);
  cam.dortgen([-0.74, 2.38, 1.11], [-0.74, 2.38, 2.14], [-0.74, 3.24, 2.04], [-0.74, 3.24, 1.11], '#1c2d38', false);
  cam.dortgen([0.68, 2.46, 1.08], [-0.68, 2.46, 1.08], [-0.68, 3.20, 1.08], [0.68, 3.20, 1.08], '#182832', false);

  // Kabin içi tasarım (yüksek panoramik görüş: göz [0, 2.86, 1.44] tablayı ve döner makarayı görür, torpido kabin içinde!)
  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0, 2.86, 1.44],
    en: 1.42,
    yTaban: 1.98,
    yCamAlt: 2.36,
    yTavan: 3.25,
    zOnCamAlt: 2.16,
    zOnCamUst: 2.04,
    zTavanArka: 1.10,
    zArka: 1.10,
    direksiyonIleri: 0.44,
    direksiyonAsagi: 0.30,
    kadranAsagi: 0.22,
    direksiyonR: 0.21,
    kolonEgim: 0.38,
    maxKmh: 30,
    maxRpm: 3000,
    tekKoltuk: true,
    ceketRenk: '#3c4e38',
  }, sec);

  // Alt şasi, motor ızgaraları, egzoz, kabin merdiveni, korkuluk ve tahıl tankı tabanı
  ayr.kutu(-0.96, 0.96, 0.62, 0.90, -2.35, 1.38, DOKUM);
  ayr.kutu(-1.00, 1.00, 2.66, 2.74, -1.50, 0.82, '#4a4334'); // tank iç tabanı
  ayr.kutu(-1.20, 1.20, 1.98, 2.05, 1.06, 2.15, KOYU); // kabin sahanlığı
  // Yan şerit + arka motor havalandırma ızgaraları
  for (const s of [-1, 1]) {
    ayr.kutu(s * 1.185 - 0.01, s * 1.185 + 0.01, 2.10, 2.26, -2.10, 0.96, KREM);
    for (let i = 0; i < 4; i++) ayr.kutu(s * 1.19 - 0.01, s * 1.19 + 0.01, 1.42 + i * 0.14, 1.47 + i * 0.14, -2.25, -1.35, KOYU);
    disAynaEkle(ayr, {
      s, xKapi: 0.78, y: 2.88, z: 2.04, en: 0.12, yuk: 0.28, kalin: 0.028, kolUzun: 0.22, ticari: true,
      ustBag: [s * 0.75, 3.00, 2.02], altBag: [s * 0.75, 2.76, 2.06], kapakRenk: KOYU,
    });
  }
  // Sol yan çıkış merdiveni + güvenlik korkuluğu
  ayr.boru([1.22, 0.68, 1.72], [1.22, 2.02, 1.72], 0.022, KOYU, 5);
  ayr.boru([1.22, 0.68, 1.32], [1.22, 2.02, 1.32], 0.022, KOYU, 5);
  for (let y = 0.85; y <= 1.85; y += 0.28) ayr.kutu(1.18, 1.26, y, y + 0.03, 1.32, 1.72, GRI);
  ayr.boru([1.18, 2.02, 2.08], [1.18, 2.86, 2.08], 0.02, SARI, 5);
  ayr.boru([1.18, 2.86, 2.08], [1.18, 2.86, 1.18], 0.02, SARI, 5);
  // Egzoz bacası + arka saman dağıtıcı kaputu
  ayr.boru([-0.92, 2.66, -1.96], [-0.92, 3.55, -1.96], 0.06, KOYU, 6);
  ayr.boru([-0.92, 3.55, -1.96], [-1.02, 3.68, -2.02], 0.052, KOYU, 5);
  ayr.kutu(-0.98, 0.98, 0.82, 1.16, -2.84, -2.42, DOKUM);
  silecekEkle(ayr, { xSol: 0.34, xSag: -0.34, yAlt: 2.40, zAlt: 2.13, boy: 0.56 });

  // Boğaz (feederhouse) + 4,2 m geniş ön kesim tablası (tabla)
  ayr.kutu(-0.68, 0.68, 0.72, 1.48, 1.42, 2.62, DOKUM); // boğaz kanalı
  ayr.kutu(-2.12, 2.12, 0.24, 0.36, 2.52, 3.42, DOKUM); // tabla alt sacı
  ayr.kutu(-2.12, 2.12, 0.36, 1.06, 2.50, 2.64, renk);  // tabla arka duvarı
  ayr.kutu(-2.14, -2.02, 0.24, 1.08, 2.50, 3.50, SARI); // sol yan duvar
  ayr.kutu(2.02, 2.14, 0.24, 1.08, 2.50, 3.50, SARI);   // sağ yan duvar
  for (const s of [-1, 1]) {
    // Sivri ekin ayırıcı burunlar + makara taşıyıcı kolları
    ayr.boru([s * 2.08, 0.32, 3.42], [s * 2.10, 0.26, 3.86], 0.042, KIRMIZI, 5, 0.015);
    ayr.boru([s * 2.06, 0.94, 2.58], [s * 2.06, 1.04, 3.30], 0.036, KOYU, 5);
  }
  // Kesici bıçak laması + helezon tambur
  ayr.kutu(-2.08, 2.08, 0.23, 0.28, 3.40, 3.52, '#b9c0c8');
  ayr.ekle(new THREE.CylinderGeometry(0.16, 0.16, 4.02, mobil ? 6 : 8).rotateZ(Math.PI / 2).translate(0, 0.54, 2.86), GRI);

  // Farlar, çalışma ışıkları, arka stoplar, sinyaller ve çift sarı tepe ikaz lambası
  for (const s of [-1, 1]) {
    const sinKanal = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    lam.kutu(s > 0 ? 0.42 : -0.70, s > 0 ? 0.70 : -0.42, 3.28, 3.38, 2.24, 2.29, '#fff4cf', LAMBA.FAR); // tavan çalışma farı
    lam.kutu(s > 0 ? 0.78 : -1.04, s > 0 ? 1.04 : -0.78, 1.48, 1.62, 1.60, 1.66, '#fff4cf', LAMBA.FAR); // yol farı
    lam.kutu(s > 0 ? 1.04 : -1.16, s > 0 ? 1.16 : -1.04, 1.48, 1.62, 1.58, 1.65, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.76 : -1.06, s > 0 ? 1.06 : -0.76, 1.24, 1.44, -2.74, -2.69, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 0.76 : -1.06, s > 0 ? 1.06 : -0.76, 1.12, 1.24, -2.74, -2.69, '#f49a1e', sinKanal);
    lam.kutu(s > 0 ? 0.42 : -0.62, s > 0 ? 0.62 : -0.42, 1.18, 1.32, -2.74, -2.69, '#f2f0e6', LAMBA.GERI);
    ayr.ekle(new THREE.CylinderGeometry(0.05, 0.055, 0.06, 6).translate(s * 0.66, 3.43, 1.18), KOYU);
    lam.ekle(new THREE.CylinderGeometry(0.06, 0.065, 0.12, 6).translate(s * 0.66, 3.51, 1.18), '#ff9c18', null, LAMBA.PLAKA);
  }
  plakaLambasiEkle(ayr, lam, 0, 1.58, -2.72);

  // Döner kırma makarası (makara Object3D; hareketli veya sade kipte ayr içine birleşik)
  const makara = new THREE.Group();
  makara.name = 'bicerdover_makara';
  makara.position.set(0, 1.04, 3.30);
  const makAg = new Ag();
  makAg.ekle(new THREE.CylinderGeometry(0.048, 0.048, 4.08, 6).rotateZ(Math.PI / 2), KOYU);
  const yildizX = mobil ? [-1.90, 0, 1.90] : [-1.90, -0.64, 0.64, 1.90];
  const kolAdet = 6;
  const makR = 0.42;
  for (let i = 0; i < kolAdet; i++) {
    const a = (i / kolAdet) * Math.PI * 2;
    const cy = Math.sin(a) * makR, cz = Math.cos(a) * makR;
    makAg.kutu(-1.98, 1.98, cy - 0.022, cy + 0.022, cz - 0.022, cz + 0.022, SARI);
    for (const sx of yildizX) makAg.boru([sx, 0, 0], [sx, cy, cz], 0.018, SARI, 4);
  }
  if (!sade) {
    const makMesh = new THREE.Mesh(makAg.geometri(true), disM);
    makMesh.castShadow = !mobil;
    makara.add(makMesh);
    grup.add(makara);
    korunan.add(makara);
    korunan.add(makMesh);
  } else {
    const P = makAg.P, N = makAg.N, Cl = makAg.C;
    for (let i = 0; i < P.length; i += 3) {
      ayr.P.push(P[i], P[i + 1] + 1.04, P[i + 2] + 3.30);
      ayr.N.push(N[i], N[i + 1], N[i + 2]);
      ayr.C.push(Cl[i], Cl[i + 1], Cl[i + 2]);
      ayr.U.push(0, 0);
    }
  }

  // Açılır-kapanır tahıl boşaltma borusu (boruAc(0..1): 0 = gövde boyunca katlı, 1 = sola dışa açık)
  const boru = new THREE.Group();
  boru.name = 'bicerdover_boru';
  boru.position.set(1.08, 2.86, 0.32);
  let boruDeger = 0;
  const boruAg = new Ag();
  boruAg.ekle(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 8), KOYU);
  boruAg.boru([0, 0.04, 0], [0, 0.18, -3.30], 0.115, KREM, 8);
  boruAg.boru([0, 0.18, -3.30], [0, -0.32, -3.42], 0.105, KOYU, 6, 0.085); // boşaltma ağzı
  if (!sade) {
    const boruMesh = new THREE.Mesh(boruAg.geometri(true), disM);
    boruMesh.castShadow = !mobil;
    boru.add(boruMesh);
    grup.add(boru);
    korunan.add(boru);
    korunan.add(boruMesh);
  } else {
    const P = boruAg.P, N = boruAg.N, Cl = boruAg.C;
    for (let i = 0; i < P.length; i += 3) {
      ayr.P.push(P[i] + 1.08, P[i + 1] + 2.86, P[i + 2] + 0.32);
      ayr.N.push(N[i], N[i + 1], N[i + 2]);
      ayr.C.push(Cl[i], Cl[i + 1], Cl[i + 2]);
      ayr.U.push(0, 0);
    }
  }

  // Tahıl tankı içindeki buğday yığını (tank doldukça yükselir)
  let tahilMesh = null;
  if (!sade) {
    const thAg = new Ag();
    thAg.kutu(-0.96, 0.96, 0.0, 0.50, -1.46, 0.78, '#dfb444');
    thAg.kutu(-0.72, 0.72, 0.48, 0.70, -1.18, 0.52, '#ecc858');
    tahilMesh = new THREE.Mesh(thAg.geometri(true), icM);
    tahilMesh.name = 'bicerdover_tahil';
    tahilMesh.position.set(0, 2.74, 0);
    tahilMesh.scale.set(1, 0.05, 1);
    tahilMesh.visible = false;
    grup.add(tahilMesh);
    korunan.add(tahilMesh);
  }

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 1.50, z: -2.735, w: 0.46, h: 0.105, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, cMesh, lMesh);

  // Ön büyük dişli tahrik tekerleri (r=0,78) + arka küçük yön tekerleri (r=0,48)
  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 1.24, zOn: 0.98, rOn: 0.78, enOn: 0.48, jantROn: 0.42,
    izArka: 1.02, zArka: -1.85, rArka: 0.48, enArka: 0.30, jantRArka: 0.26,
    kolOn: 6, kolArka: 5, disli: true, traktor: true, mobil, sade, jantRenk: '#e4b832', aksCubugu: true, malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.90, y: 1.55, z: 1.66 }, { x: -0.90, y: 1.55, z: 1.66 }],
    stopNoktalari: [{ x: 0.92, y: 1.34, z: -2.74 }, { x: -0.92, y: 1.34, z: -2.74 }],
    ek: {
      makara,
      boru,
      tablaGenislik: 4.2,
      tablaZ: 3.10,
      boruAc(t) {
        boruDeger = Math.max(0, Math.min(1, Number(t) || 0));
        boru.rotation.y = -boruDeger * 1.48; // 0 = arkaya katlı (-Z), 1 = sola (+X) dışa açık!
      },
      boruAcikMi() { return boruDeger; },
      tankDoluluk(t) {
        if (!tahilMesh) return;
        const u = Math.max(0, Math.min(1, Number(t) || 0));
        tahilMesh.visible = u > 0.02;
        tahilMesh.scale.y = Math.max(0.05, u);
      },
    },
  });
}

// =====================================================================
// 9. TIR (çekici + 3 dingilli dorse: tenteli veya konteyner yük, TR/IR plaka, markasız)
// =====================================================================
function tirKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const yukTipi = sec.yukTipi === 'konteyner' ? 'konteyner' : 'tente';
  const dorseRenk = sec.dorseRenk ?? (yukTipi === 'konteyner' ? '#2c5b7c' : '#d6d4cc');
  const plakaSec = sec.plaka ?? rastgeleTirPlaka(sec.ulke === 'IR' ? 'IR' : 'TR');
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, { ...sec, plaka: plakaSec }, {
    kir: 0.38,
    camSaydam: 0.30,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const gov = new Ag(), ayr = new Ag(), icAg = new Ag(), cam = new Ag(), lam = new Ag();
  const KOYU = '#202328', SASI = '#2b2f36', GRI = '#8f959e', ALUM = '#c4c8cf', KIRMIZI = '#c8261e', SARI = '#f0a61c';

  // Çekici kabini (COE yüksek tavanlı uzun yol çekicisi: z = +2.55..+5.45, x = ±1.22, y = 0.78..3.46)
  gov.kutu(-1.22, 1.22, 0.78, 2.02, 2.65, 5.45, renk);
  gov.kutu(-1.20, 1.20, 2.02, 3.32, 2.65, 4.18, renk); // yataklı arka kabin
  gov.kutu(-1.20, 1.20, 3.06, 3.38, 4.16, 5.38, renk); // üst alınlık
  gov.kutu(-1.12, 1.12, 3.36, 3.74, 2.66, 3.92, renk); // rüzgâr deflektörü
  for (const s of [-1, 1]) {
    gov.dikme([s * 1.16, 2.02, 5.40], [s * 1.16, 3.12, 5.30], 0.09, 0.09, renk);
    gov.dikme([s * 1.16, 2.02, 4.18], [s * 1.16, 3.12, 4.18], 0.09, 0.09, renk);
  }
  boyaMeshEkle(grup, gov.geometri(true), disM, boyaSayac);

  // Tek katlı çekici camları
  cam.dortgen([-1.12, 2.05, 5.41], [1.12, 2.05, 5.41], [1.12, 3.06, 5.31], [-1.12, 3.06, 5.31], '#1a2c38', false);
  cam.dortgen([1.19, 2.05, 5.34], [1.19, 2.05, 4.20], [1.19, 3.04, 4.20], [1.19, 3.04, 5.26], '#182a35', false);
  cam.dortgen([-1.19, 2.05, 4.20], [-1.19, 2.05, 5.34], [-1.19, 3.04, 5.26], [-1.19, 3.04, 4.20], '#182a35', false);

  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0.64, 2.64, 4.66],
    en: 2.24,
    yTaban: 1.48,
    yCamAlt: 2.04,
    yTavan: 3.12,
    zOnCamAlt: 5.38,
    zOnCamUst: 5.28,
    zTavanArka: 2.75,
    zArka: 2.75,
    direksiyonIleri: 0.48,
    direksiyonAsagi: 0.32,
    kadranAsagi: 0.24,
    direksiyonR: 0.23,
    kolonEgim: 0.40,
    maxKmh: 120,
    maxRpm: 3000,
    ceketRenk: '#2e3c4c',
  }, sec);

  // Çekici tampon, panjur, yakıt tankları, 5. teker şasisi, dik aynalar
  ayr.kutu(-1.24, 1.24, 0.44, 0.86, 5.34, 5.58, KOYU);
  ayr.kutu(-0.92, 0.92, 0.92, 1.88, 5.44, 5.51, KOYU); // ön panjur
  for (let i = 0; i < 5; i++) ayr.kutu(-0.86, 0.86, 1.00 + i * 0.17, 1.05 + i * 0.17, 5.50, 5.53, GRI);
  ayr.kutu(-0.62, 0.62, 0.72, 1.06, 0.40, 4.90, SASI); // çekici şasisi
  ayr.kutu(-1.14, -0.66, 0.56, 1.06, 1.75, 2.95, ALUM); // sağ mazot deposu
  ayr.kutu(0.66, 1.14, 0.56, 1.06, 1.75, 2.95, ALUM);  // sol mazot deposu
  for (const s of [-1, 1]) {
    disAynaEkle(ayr, {
      s, xKapi: 1.22, y: 2.52, z: 5.22, en: 0.13, yuk: 0.40, kalin: 0.03, kolUzun: 0.22, ticari: true,
      ustBag: [s * 1.18, 2.72, 5.20], altBag: [s * 1.18, 2.34, 5.26], kapakRenk: KOYU,
    });
  }

  // Dorse şasisi + yan koruma demirleri + arka tampon (z = -7.15..+2.10)
  ayr.kutu(-1.18, 1.18, 1.06, 1.26, -7.12, 2.08, SASI);
  for (const s of [-1, 1]) {
    ayr.kutu(s * 1.22 - 0.03, s * 1.22 + 0.03, 0.52, 0.60, -2.55, 0.45, ALUM);
    ayr.kutu(s * 1.22 - 0.03, s * 1.22 + 0.03, 0.72, 0.80, -2.55, 0.45, ALUM);
  }
  ayr.kutu(-1.22, 1.22, 0.46, 0.62, -7.18, -7.02, ALUM); // arka tampon
  // ECE arka reflektif uyarı levhaları
  for (const s of [-1, 1]) {
    ayr.kutu(s * 0.85 - 0.22, s * 0.85 + 0.22, 1.06, 1.22, -7.16, -7.12, SARI);
    ayr.kutu(s * 0.85 - 0.14, s * 0.85 + 0.14, 1.09, 1.19, -7.17, -7.14, KIRMIZI);
  }

  // Dorse yük gövdesi: tenteli (tente) veya oluklu 40ft konteyner (konteyner) — firma yazısı yok!
  if (yukTipi === 'konteyner') {
    ayr.kutu(-1.24, 1.24, 1.26, 3.74, -7.10, 2.05, dorseRenk);
    // Konteyner dikey oluk kaburgaları ve köşe kilit blokları
    const olukAdet = mobil ? 6 : 11;
    for (let i = 0; i < olukAdet; i++) {
      const z = -6.75 + (i / (olukAdet - 1)) * 8.40;
      ayr.kutu(-1.265, 1.265, 1.38, 3.62, z - 0.07, z + 0.07, dorseRenk);
    }
    for (const sx of [-1.24, 1.24]) for (const sz of [-7.08, 2.03]) {
      ayr.kutu(sx - 0.06, sx + 0.06, 1.24, 1.40, sz - 0.08, sz + 0.08, KOYU);
      ayr.kutu(sx - 0.06, sx + 0.06, 3.60, 3.76, sz - 0.08, sz + 0.08, KOYU);
    }
  } else {
    // Tenteli dorse (branda + yan gergi kayışları + alüminyum yan kapak + arka kapı kilit çubukları)
    ayr.kutu(-1.25, 1.25, 1.26, 1.82, -7.10, 2.06, ALUM);
    ayr.kutu(-1.24, 1.24, 1.82, 3.82, -7.10, 2.06, dorseRenk);
    ayr.kutu(-1.25, 1.25, 3.74, 3.86, -7.12, 2.08, '#eceae2'); // tavan çıtası
    const kayisAdet = mobil ? 5 : 9;
    for (let i = 0; i < kayisAdet; i++) {
      const z = -6.5 + (i / (kayisAdet - 1)) * 8.0;
      ayr.kutu(-1.26, 1.26, 1.82, 3.74, z - 0.025, z + 0.025, '#8a8d94');
    }
  }
  // Dorse arka çift kapı dikey kilit çubukları
  ayr.kutu(-0.015, 0.015, 1.30, 3.72, -7.13, -7.09, KOYU);
  for (const sx of [-0.32, 0.32]) ayr.kutu(sx - 0.02, sx + 0.02, 1.38, 3.65, -7.14, -7.10, GRI);

  // Farlar, tavan gabari ışıkları, yan sarı işaretler ve arka stoplar
  for (const s of [-1, 1]) {
    const sinK = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    lam.kutu(s > 0 ? 0.72 : -1.10, s > 0 ? 1.10 : -0.72, 0.56, 0.76, 5.54, 5.60, '#fff4cf', LAMBA.FAR);
    lam.kutu(s > 0 ? 1.10 : -1.22, s > 0 ? 1.22 : -1.10, 0.56, 0.76, 5.50, 5.58, SARI, sinK);
    lam.kutu(s > 0 ? 0.88 : -1.04, s > 0 ? 1.04 : -0.88, 3.24, 3.34, 5.34, 5.40, '#ffae24', LAMBA.FAR); // tavan gabari
    lam.kutu(s > 0 ? 0.78 : -1.14, s > 0 ? 1.14 : -0.78, 0.72, 0.92, -7.18, -7.12, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 1.14 : -1.22, s > 0 ? 1.22 : -1.14, 0.72, 0.92, -7.18, -7.12, SARI, sinK);
    lam.kutu(s > 0 ? 0.58 : -0.76, s > 0 ? 0.76 : -0.58, 0.72, 0.86, -7.18, -7.12, '#f2f0e6', LAMBA.GERI);
    lam.kutu(s > 0 ? 1.06 : -1.20, s > 0 ? 1.20 : -1.06, 3.66, 3.76, -7.15, -7.10, '#d81e18', LAMBA.STOP); // üst arka gabari
  }
  plakaLambasiEkle(ayr, lam, 0, 0.96, -7.14);

  // Dorse arka 3 dingil tekerleri (durağan teker olarak ayr içine eklenir → sade kipte toplam çizim ≤ 3!)
  for (const dz of [-5.75, -4.45, -3.15]) {
    const tAg = new Ag();
    tekerGeometrisiEkle(tAg, { cx: 1.08, r: 0.52, en: 0.34, jantR: 0.28, kol: 5, disli: false, sol: true, mobil: true, jantRenk: '#bfc4cc' });
    tekerGeometrisiEkle(tAg, { cx: -1.08, r: 0.52, en: 0.34, jantR: 0.28, kol: 5, disli: false, sol: false, mobil: true, jantRenk: '#bfc4cc' });
    for (let i = 0; i < tAg.P.length; i += 3) {
      ayr.P.push(tAg.P[i], tAg.P[i + 1] + 0.52, tAg.P[i + 2] + dz);
      ayr.N.push(tAg.N[i], tAg.N[i + 1], tAg.N[i + 2]);
      ayr.C.push(tAg.C[i], tAg.C[i + 1], tAg.C[i + 2]);
      ayr.U.push(0, 0);
    }
  }

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 0.62, z: 5.60, w: 0.54, h: 0.12, arka: false },
    { x: 0, y: 0.86, z: -7.16, w: 0.54, h: 0.12, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, cMesh, lMesh);

  // Çekici ön + arka tahrik dingili
  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 1.08, zOn: 4.35, rOn: 0.52, enOn: 0.30, jantROn: 0.28,
    izArka: 1.06, zArka: 1.35, rArka: 0.52, enArka: 0.38, jantRArka: 0.28,
    kolOn: 5, kolArka: 5, disli: true, mobil: true, sade, jantRenk: '#c8cdd4', aksCubugu: true, malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.90, y: 0.66, z: 5.62 }, { x: -0.90, y: 0.66, z: 5.62 }],
    stopNoktalari: [{ x: 0.96, y: 0.82, z: -7.20 }, { x: -0.96, y: 0.82, z: -7.20 }],
    ek: { yukTipi, yariBoy: 6.4, yariEn: 1.32 },
  });
}

// =====================================================================
// 10. ŞEHİRLERARASI OTOBÜS (yüksek tabanlı tur/yolcu otobüsü, markasız)
// =====================================================================
function otobusKur(turBilgi, sec = {}) {
  const mobil = !!sec.mobil;
  const seritRenk = sec.seritRenk ?? '#1e4b82';
  const { grup, disM, icM, camM, lamba, renk, plaka, ozelM, sade } = aracTabaniKur(turBilgi, sec, {
    kir: 0.22,
    camSaydam: 0.30,
  });
  const korunan = new Set();
  const boyaSayac = { n: 0 };

  const gov = new Ag(), ayr = new Ag(), icAg = new Ag(), cam = new Ag(), lam = new Ag();
  const KOYU = '#1d2128', GRI = '#626770', SARI = '#f49a1e';

  // Modern yüksek tabanlı otobüs gövdesi (z = -5.75..+5.75, x = ±1.26, y = 0.46..3.52)
  const govProfil = [
    [-5.72, 0.54], [5.58, 0.48], [5.76, 0.96], [5.68, 1.88], [5.38, 3.34],
    [5.06, 3.52], [-5.48, 3.52], [-5.74, 3.30], [-5.78, 0.82],
  ];
  boyaMeshEkle(grup, profilGeo(govProfil, 2.50, 0.04, 1, renk), disM, boyaSayac);

  // Panoramik koyu yan cam kuşağı + ön geniş cam + arka üst cam (tek katlı)
  cam.dortgen([-1.14, 1.56, 5.71], [1.14, 1.56, 5.71], [1.12, 3.24, 5.40], [-1.12, 3.24, 5.40], '#162734', false);
  cam.dortgen([1.255, 1.86, 5.10], [1.255, 1.86, -5.25], [1.255, 3.16, -5.25], [1.255, 3.16, 5.10], '#14232e', false);
  cam.dortgen([-1.255, 1.86, -5.25], [-1.255, 1.86, 5.10], [-1.255, 3.16, 5.10], [-1.255, 3.16, -5.25], '#14232e', false);
  cam.dortgen([1.06, 2.22, -5.74], [-1.06, 2.22, -5.74], [-1.06, 3.12, -5.74], [1.06, 3.12, -5.74], '#14232e', false);

  const icSon = aracIciKur(grup, korunan, icAg, lam, icM, lamba.mat, {
    tur: turBilgi.tur,
    goz: [0.68, 2.58, 4.72],
    en: 2.34,
    yTaban: 1.44,
    yCamAlt: 1.86,
    yTavan: 3.34,
    zOnCamAlt: 5.66,
    zOnCamUst: 5.38,
    zTavanArka: -5.40,
    zArka: -5.40,
    direksiyonIleri: 0.56,
    direksiyonAsagi: 0.34,
    kadranAsagi: 0.24,
    direksiyonR: 0.23,
    kolonEgim: 0.42,
    maxKmh: 130,
    maxRpm: 3500,
    ceketRenk: '#253244',
  }, sec);

  // Tavan klima ünitesi, yan tasarım şeridi (yazısız), bagaj kapak çizgileri, ön/arka tampon, otobüs aynaları
  ayr.kutu(-0.92, 0.92, 3.52, 3.76, -1.75, 1.85, '#e8e6de');
  ayr.kutu(-0.84, 0.84, 3.60, 3.72, -1.65, 1.75, '#c4c7ce');
  ayr.kutu(-1.26, 1.26, 0.42, 0.72, 5.56, 5.82, KOYU);
  ayr.kutu(-1.26, 1.26, 0.46, 0.76, -5.84, -5.66, KOYU);
  ayr.kutu(-0.78, 0.78, 0.78, 1.28, 5.68, 5.75, KOYU); // ön ızgara
  for (const s of [-1, 1]) {
    ayr.kutu(s * 1.26 - 0.01, s * 1.26 + 0.01, 1.56, 1.82, -5.45, 5.20, seritRenk);
    // Cam direkleri + bagaj kapağı bölme çizgileri
    for (const z of [3.5, 1.6, -0.3, -2.2, -4.1]) {
      ayr.kutu(s * 1.26 - 0.008, s * 1.26 + 0.008, 1.86, 3.16, z - 0.05, z + 0.05, KOYU);
      ayr.kutu(s * 1.26 - 0.008, s * 1.26 + 0.008, 0.62, 1.52, z - 0.015, z + 0.015, GRI);
    }
    disAynaEkle(ayr, {
      s, xKapi: 1.24, y: 2.34, z: 5.76, en: 0.14, yuk: 0.36, kalin: 0.03, kolUzun: 0.24, ticari: true,
      ustBag: [s * 1.22, 2.52, 5.44], altBag: [s * 1.22, 2.26, 5.52], kapakRenk: KOYU,
    });
  }
  // Sağ yolcu giriş kapıları (ön ve orta)
  for (const kz of [4.45, -0.85]) ayr.kutu(-1.27, -1.24, 0.56, 2.75, kz - 0.48, kz + 0.48, '#232830');

  // Farlar, sinyaller, arka dikey stoplar, üst gabari ışıkları
  for (const s of [-1, 1]) {
    const sinK = s > 0 ? LAMBA.SOL_SINYAL : LAMBA.SAG_SINYAL;
    lam.kutu(s > 0 ? 0.72 : -1.16, s > 0 ? 1.16 : -0.72, 0.84, 1.04, 5.72, 5.78, '#fff4cf', LAMBA.FAR);
    lam.kutu(s > 0 ? 1.16 : -1.24, s > 0 ? 1.24 : -1.16, 0.84, 1.04, 5.66, 5.76, SARI, sinK);
    lam.kutu(s > 0 ? 0.86 : -1.04, s > 0 ? 1.04 : -0.86, 3.34, 3.44, 5.26, 5.34, '#fff2c8', LAMBA.FAR);
    lam.kutu(s > 0 ? 0.90 : -1.18, s > 0 ? 1.18 : -0.90, 0.98, 1.66, -5.80, -5.74, '#cc0808', LAMBA.STOP);
    lam.kutu(s > 0 ? 0.90 : -1.18, s > 0 ? 1.18 : -0.90, 0.84, 0.98, -5.80, -5.74, SARI, sinK);
    lam.kutu(s > 0 ? 0.90 : -1.18, s > 0 ? 1.18 : -0.90, 0.72, 0.84, -5.80, -5.74, '#f2f0e6', LAMBA.GERI);
    lam.kutu(s > 0 ? 0.96 : -1.12, s > 0 ? 1.12 : -0.96, 3.34, 3.44, -5.76, -5.70, '#d81e18', LAMBA.STOP);
  }
  plakaLambasiEkle(ayr, lam, 0, 1.08, -5.78);

  const plakaMesh = plakaEkle(grup, ayr, [
    { x: 0, y: 0.58, z: 5.83, w: 0.54, h: 0.12, arka: false },
    { x: 0, y: 0.98, z: -5.80, w: 0.54, h: 0.12, arka: true },
  ], plaka, sade);

  const aMesh = new THREE.Mesh(ayr.geometri(true), disM);
  aMesh.castShadow = !mobil || !sade; aMesh.receiveShadow = true;
  const iMesh = new THREE.Mesh(icAg.geometri(true), icM);
  iMesh.receiveShadow = true;
  const cMesh = new THREE.Mesh(cam.geometri(sade), camM);
  const lMesh = new THREE.Mesh(lam.geometri(true, true), lamba.mat);
  grup.add(aMesh, iMesh, cMesh, lMesh);

  const { tekerler, onlar } = tekerTakimiKur(grup, korunan, {
    izOn: 1.08, zOn: 3.45, rOn: 0.50, enOn: 0.30, jantROn: 0.28,
    izArka: 1.06, zArka: -2.85, rArka: 0.50, enArka: 0.38, jantRArka: 0.28,
    kolOn: 6, kolArka: 6, disli: true, mobil: true, sade, jantRenk: '#cfd4dc', aksCubugu: true, malzemeFn: ozelM,
  });

  return aracBitir({
    grup, disM, lamba, plakaMesh, tekerler, onlar, korunan, turBilgi, boyaSayac, icSon,
    farNoktalari: [{ x: 0.94, y: 0.94, z: 5.79 }, { x: -0.94, y: 0.94, z: 5.79 }],
    stopNoktalari: [{ x: 1.04, y: 1.32, z: -5.82 }, { x: -1.04, y: 1.32, z: -5.82 }],
    ek: { yariBoy: 5.8, yariEn: 1.30 },
  });
}

// =====================================================================
// ANA FABRİKA
// =====================================================================
const EK_ARAC_BILGI = {
  tir: {
    tur: 'tir',
    ad: 'Uzun Yol Tırı',
    etiket: 'Ağır Yük',
    aciklama: 'Yüksek kabinli çekici ve 3 dingilli tenteli/konteyner dorse. D100 Gürbulak hattı ağır taşımacılığı.',
    varsayilanRenk: '#e8e6de',
    varsayilanPlaka: '04 TR 404',
    surusAyar: { maxHiz: 22.5, ivme: 3.8, fren: 10.2, donus: 0.65, agirlik: 18500, yerdenYukseklik: 0.38, tekerYaricap: 0.52, aks: 3.80 },
  },
};

// Gerçekçi yeniden yapımlar (arac-sedan.js, arac-hatchback.js, arac-ticari.js, arac-koy-minibus.js, arac-traktor.js):
// yeni kurucu null döndürürse (henüz hazır değil ya da o sürümü, ör. trafik sade sürümü, yok) eski model kurulur.
const yeniYoksaEski = (yeni, eski) => (b, s) => yeni({ ...(s ?? {}), plakaMalzemesi }, b) ?? eski(b, s);
const KURUCULAR = {
  sedan: yeniYoksaEski(sedanOlustur, (b, s) => sedanKur(b, s, false)),
  hatchback: yeniYoksaEski(hatchbackOlustur, (b, s) => hatchbackKur(b, s)),
  kamyonet: yeniYoksaEski(kamyonetOlustur, (b, s) => kamyonetKur(b, s)),
  minibus: yeniYoksaEski(koyMinibusuOlustur, (b, s) => minibusKur(b, s)),
  traktor: (b, s) => traktorOlustur({ ...s, plakaMalzemesi, traktorRomorkGeometri }, b) ?? traktorKur(b, s),
  panelvan: yeniYoksaEski(panelvanOlustur, (b, s) => panelvanKur(b, s)),
  taksi: yeniYoksaEski((s, b) => sedanOlustur({ ...s, taksi: true }, b), (b, s) => sedanKur(b, s, true)),
  bicerdover: yeniYoksaEski(bicerdoverOlustur, (b, s) => bicerdoverKur(b, s)),
  tir: yeniYoksaEski(tirOlustur, (b, s) => tirKur(b, s)),
  otobus: yeniYoksaEski(otobusOlustur, (b, s) => otobusKur(b, s)),
  spor: (b, s) => sporArabaOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  luks: (b, s) => luksArabaOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  buyuksuv: (b, s) => buyuksuvOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  sportif: (b, s) => sportifOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  suv: (b, s) => suvOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  makam: (b, s) => makamOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  pikap: (b, s) => pikapOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  station: (b, s) => stationOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  kamyon: (b, s) => kamyonOlustur({ ...(s ?? {}), plakaMalzemesi }, b),
  // 4x4 garajda (vitrin) ve arazi kipinde aynı model; sürüşü kasaba arabası değil arazi kipi yapar (ornek.js)
  kesif: (b, s = {}) => {
    const sec = { mobil: !!s?.mobil, renk: s?.renk ?? b.varsayilanRenk, plaka: s?.plaka ?? b.varsayilanPlaka, plakaMalzemesi };
    const eski = typeof location !== 'undefined' && new URLSearchParams(location.search).get('kesif') === 'eski';
    let m = null;
    if (!eski) { try { m = kesif2AraciOlustur(sec); } catch (h) { console.warn('yeni 4x4 gövdesi kurulamadı, eskisi kullanılıyor', h); } }
    m ??= kesifAraciOlustur(sec);
    const plakaMesh = m.grup.getObjectByName('kesif_plaka');
    m.plakaAyarla = (yazi) => { if (!plakaMesh || !yazi) return; const eski = plakaMesh.material; plakaMesh.material = plakaMalzemesi(yazi); if (eski && eski !== plakaMesh.material) eski.dispose(); };
    m.surusAyar = { ...b.surusAyar };
    m.tekerler = []; m.onlar = [];
    return m;
  },
  motor: (b, s) => motorOlustur(s ?? {}, b),
  enduro: (b, s) => enduroOlustur(s ?? {}, b),
  hiper: (b, s) => hiperOlustur(s ?? {}, b),
  naked: (b, s) => nakedOlustur(s ?? {}, b),
};

export function aracBilgiAl(tur) {
  return ARAC_TURLERI.find((a) => a.tur === tur) ?? EK_ARAC_BILGI[tur] ?? ARAC_TURLERI[0];
}

export function aracModeliOlustur(tur = 'sedan', sec = {}) {
  const bilgi = aracBilgiAl(tur);
  const fn = KURUCULAR[bilgi.tur] ?? KURUCULAR.sedan;
  return fn(bilgi, sec);
}

export const modelOlustur = aracModeliOlustur;
export const ARAC_KATALOG = ARAC_TURLERI;

// =====================================================================
// KAMYONET YÜK MODELLERİ (patates çuvalı, buğday çuvalı, süt güğümü, saman balyası, sebze kasası)
// Kasa içi ölçüsüne göre dizilebilen tek Mesh veya InstancedMesh (1 çizim!)
// =====================================================================
export const KAMYONET_KASA = { x0: -0.82, x1: 0.82, yTaban: 0.88, z0: -2.30, z1: 0.04 };

const YUK_BILGI = {
  patates: { ad: 'Patates Çuvalı', boyut: { x: 0.58, y: 0.32, z: 0.42 }, malz: 'mat' },
  bugday:  { ad: 'Buğday Çuvalı',  boyut: { x: 0.62, y: 0.30, z: 0.44 }, malz: 'mat' },
  sut:     { ad: 'Süt Güğümü',     boyut: { x: 0.32, y: 0.56, z: 0.32 }, malz: 'metal' },
  saman:   { ad: 'Saman Balyası',  boyut: { x: 0.76, y: 0.38, z: 0.46 }, malz: 'mat' },
  sebze:   { ad: 'Sebze Kasası',   boyut: { x: 0.54, y: 0.30, z: 0.38 }, malz: 'mat' },
};
export const YUK_TURLERI = Object.keys(YUK_BILGI);

function yukTuruNorm(tur) {
  const s = String(tur ?? 'patates').toLowerCase()
    .replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ş/g, 's').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ç/g, 'c');
  if (s.includes('bugday') || s.includes('un')) return 'bugday';
  if (s.includes('sut') || s.includes('gugum')) return 'sut';
  if (s.includes('saman') || s.includes('balya') || s.includes('ot')) return 'saman';
  if (s.includes('sebze') || s.includes('kasa') || s.includes('meyve')) return 'sebze';
  return 'patates';
}

const _yukGeoOnbellek = new Map();
let _yukMat = null, _yukMetalMat = null;

function yukGeometriAl(anahtar) {
  let g = _yukGeoOnbellek.get(anahtar);
  if (g) return g;
  const ag = new Ag();

  if (anahtar === 'patates') {
    // Dolgun çuval bezi (jüt) patates çuvalı + büzülmüş ağız + ip bağı
    ag.ekle(new THREE.IcosahedronGeometry(0.28, 1).scale(1.06, 0.62, 0.78).translate(0, 0.165, 0), '#b49266');
    ag.ekle(new THREE.IcosahedronGeometry(0.24, 1).scale(1.02, 0.44, 0.74).translate(-0.02, 0.11, 0), '#a8875d');
    ag.ekle(new THREE.CylinderGeometry(0.055, 0.105, 0.08, 7).rotateZ(Math.PI / 2).translate(0.27, 0.165, 0), '#bfa074'); // bağlı uç
    ag.ekle(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 7).rotateZ(Math.PI / 2).translate(0.24, 0.165, 0), '#4a3826'); // ip bağı
    // Hafif patates kabarıklıkları
    ag.ekle(new THREE.IcosahedronGeometry(0.08, 0).scale(1.2, 0.7, 1.0).translate(-0.14, 0.25, 0.06), '#be9c70');
    ag.ekle(new THREE.IcosahedronGeometry(0.075, 0).scale(1.1, 0.7, 1.0).translate(0.06, 0.26, -0.05), '#aa895e');
  } else if (anahtar === 'bugday') {
    // Krem kanvas buğday çuvalı + kırmızı/lacivert dokuma şerit + yumuşak köşe dikişleri
    ag.ekle(new THREE.BoxGeometry(0.56, 0.23, 0.38).translate(0, 0.125, 0), '#e2d8be');
    ag.ekle(new THREE.IcosahedronGeometry(0.28, 1).scale(1.08, 0.50, 0.76).translate(0, 0.15, 0), '#dcd1b4');
    ag.kutu(-0.08, 0.08, 0.025, 0.275, -0.205, 0.205, '#a8342a'); // kırmızı orta şerit
    ag.kutu(-0.13, -0.09, 0.035, 0.270, -0.202, 0.202, '#2d4c70'); // lacivert ince şerit
    ag.kutu(0.09, 0.13, 0.035, 0.270, -0.202, 0.202, '#2d4c70');
    for (const sx of [-0.28, 0.28]) for (const sz of [-0.16, 0.16]) {
      ag.ekle(new THREE.IcosahedronGeometry(0.042, 0).scale(1.15, 0.75, 0.9).translate(sx, 0.14, sz), '#d5c9aa');
    }
  } else if (anahtar === 'sut') {
    // Klasik alüminyum Anadolu süt güğümü (silindir gövde + daralan boyun + kapak + çift kulp)
    ag.ekle(new THREE.CylinderGeometry(0.145, 0.150, 0.36, 12).translate(0, 0.18, 0), '#cdd4dc');
    ag.ekle(new THREE.CylinderGeometry(0.095, 0.145, 0.10, 12).translate(0, 0.41, 0), '#dce2e8'); // omuz daralması
    ag.ekle(new THREE.CylinderGeometry(0.092, 0.095, 0.06, 12).translate(0, 0.48, 0), '#c4ccd4'); // boyun
    ag.ekle(new THREE.CylinderGeometry(0.105, 0.108, 0.04, 12).translate(0, 0.53, 0), '#aeb7c2'); // kapak
    ag.kutu(-0.045, 0.045, 0.55, 0.568, -0.012, 0.012, '#8b939e'); // kapak tutamağı
    ag.ekle(new THREE.TorusGeometry(0.148, 0.009, 5, 14).rotateX(Math.PI / 2).translate(0, 0.025, 0), '#9aa3ae'); // alt takviye halkası
    for (const s of [-1, 1]) {
      ag.boru([s * 0.13, 0.36, 0], [s * 0.175, 0.42, 0], 0.011, '#8c95a0', 5);
      ag.boru([s * 0.175, 0.42, 0], [s * 0.11, 0.46, 0], 0.011, '#8c95a0', 5);
    }
  } else if (anahtar === 'saman') {
    // Altın sarısı dikdörtgen saman balyası + çift siyah balya ipi
    ag.kutu(-0.37, 0.37, 0.0, 0.36, -0.22, 0.22, '#d5b254');
    ag.kutu(-0.38, 0.38, 0.03, 0.33, -0.21, 0.21, '#c7a246');
    ag.kutu(-0.36, 0.36, 0.34, 0.38, -0.20, 0.20, '#dfbe64'); // üst saman dokusu
    for (const bx of [-0.18, 0.18]) {
      ag.kutu(bx - 0.014, bx + 0.014, -0.002, 0.384, -0.228, 0.228, '#3a3022'); // bağlama ipi
    }
  } else {
    // Çıtalı ahşap sebze kasası + taze domates, biber ve patlıcanlar
    const AH = '#9c7142', AH2 = '#825c34';
    ag.kutu(-0.26, 0.26, 0.0, 0.025, -0.18, 0.18, AH2); // taban
    for (const sx of [-0.25, 0.25]) for (const sz of [-0.17, 0.17]) ag.kutu(sx - 0.018, sx + 0.018, 0.0, 0.25, sz - 0.018, sz + 0.018, AH2);
    for (const y of [0.055, 0.135, 0.215]) {
      ag.kutu(-0.265, 0.265, y - 0.022, y + 0.022, 0.168, 0.186, AH);
      ag.kutu(-0.265, 0.265, y - 0.022, y + 0.022, -0.186, -0.168, AH);
      ag.kutu(0.248, 0.266, y - 0.022, y + 0.022, -0.18, 0.18, AH);
      ag.kutu(-0.266, -0.248, y - 0.022, y + 0.022, -0.18, 0.18, AH);
    }
    // Kasa içi sebzeler (domates, yeşil biber, patlıcan)
    for (let ix = -2; ix <= 2; ix++) for (let iz = -1; iz <= 1; iz++) {
      const x = ix * 0.095, z = iz * 0.095, k = Math.abs(ix * 3 + iz) % 3;
      if (k === 0) ag.ekle(new THREE.IcosahedronGeometry(0.052, 0).scale(1.0, 0.85, 1.0).translate(x, 0.24, z), '#c93326');
      else if (k === 1) ag.ekle(new THREE.IcosahedronGeometry(0.048, 0).scale(1.3, 0.75, 0.8).translate(x, 0.24, z), '#3d7d38');
      else ag.ekle(new THREE.IcosahedronGeometry(0.052, 0).scale(1.25, 0.8, 0.85).translate(x, 0.24, z), '#4c2856');
    }
  }

  g = ag.geometri(true, false);
  _yukGeoOnbellek.set(anahtar, g);
  return g;
}

export function yukModeliOlustur(tur = 'patates', sec = {}) {
  const anahtar = yukTuruNorm(tur);
  const bilgi = YUK_BILGI[anahtar];
  const geo = yukGeometriAl(anahtar);
  if (!_yukMat) _yukMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0.04 });
  if (!_yukMetalMat) _yukMetalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.62 });
  const mat = bilgi.malz === 'metal' ? _yukMetalMat : _yukMat;

  const kasa = sec.kasa ?? KAMYONET_KASA;
  const kasaDuzen = sec.duzen === 'kasa' || (Number(sec.adet) || 1) > 1;
  const grup = new THREE.Group();
  grup.name = 'yuk_' + anahtar;

  if (!kasaDuzen) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = !sec.mobil;
    mesh.receiveShadow = true;
    grup.add(mesh);
    return {
      mesh, grup, tur: anahtar, ad: bilgi.ad, boyut: { ...bilgi.boyut },
      adetAyarla(n) { mesh.visible = (Number(n) || 0) > 0; },
      dispose() { if (grup.parent) grup.parent.remove(grup); },
    };
  }

  // Kasa içine kat kat otomatik dizilim (InstancedMesh = 1 çizim!)
  const en = kasa.x1 - kasa.x0, boy = kasa.z1 - kasa.z0;
  const bx = bilgi.boyut.x + 0.03, by = bilgi.boyut.y * 0.94, bz = bilgi.boyut.z + 0.03;
  const nx = Math.max(1, Math.floor(en / bx));
  const nz = Math.max(1, Math.floor(boy / bz));
  const hedef = Math.max(1, Math.floor(Number(sec.adet) || (nx * nz)));
  const kapasite = Math.max(hedef, Math.min(48, nx * nz * 3));

  const im = new THREE.InstancedMesh(geo, mat, kapasite);
  im.name = 'yuk_im_' + anahtar;
  im.castShadow = !sec.mobil;
  im.receiveShadow = true;
  const o = new THREE.Object3D();
  const dx = en / nx, dz = boy / nz;
  for (let i = 0; i < kapasite; i++) {
    const kat = Math.floor(i / (nx * nz));
    const rem = i % (nx * nz);
    const ix = rem % nx;
    const iz = Math.floor(rem / nx);
    // Üst katlarda hafif şaşırtmalı ve doğal açılı istif
    const sapX = (((i * 37) % 11) / 11 - 0.5) * 0.035;
    const sapZ = (((i * 53) % 11) / 11 - 0.5) * 0.035;
    const aciY = (((i * 19) % 9) / 9 - 0.5) * (anahtar === 'sut' ? 0.6 : 0.14);
    o.position.set(
      kasa.x0 + (ix + 0.5) * dx + sapX,
      kasa.yTaban + kat * by,
      kasa.z0 + (iz + 0.5) * dz + sapZ,
    );
    o.rotation.set(0, aciY, 0);
    o.scale.setScalar(1);
    o.updateMatrix();
    im.setMatrixAt(i, o.matrix);
  }
  im.instanceMatrix.needsUpdate = true;
  im.count = Math.min(hedef, kapasite);
  im.computeBoundingSphere();
  grup.add(im);

  return {
    mesh: im, grup, tur: anahtar, ad: bilgi.ad, boyut: { ...bilgi.boyut }, kapasite,
    adetAyarla(n) {
      const c = Math.max(0, Math.min(kapasite, Math.floor(Number(n) || 0)));
      im.count = c;
      im.visible = c > 0;
    },
    dispose() {
      if (grup.parent) grup.parent.remove(grup);
      im.dispose();
    },
  };
}
