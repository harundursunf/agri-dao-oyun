// Yürüme çarşısı (yaya caddesi): döşeme deseni, dükkân tabelaları, eğri aydınlatma direkleri, çelik babalar, askılar.
// Kaynak: Harun'un verdiği iki yürüyüş videosu (ciktilar/merkez/gercek/video ve video2). İlki s = 235 kavşağından (KVK köşesi)
// Belediye'ye doğru iner (235-147, kesinti, 146-106); ikincisi Belediye ucundan 102 kavşağına çıkar (s 19-98). İkisi 102'de
// buluşur (Kuaför Berat, Kümeşçi ve Köşe Berber ikisinde de görünür). Binalar tapu katı, uydu ve videodaki sırayla eşleştirildi;
// dükkân enleri yaklaşıktır. s: caddenin başından (Belediye ucu) metre.
//   yan 1: Belediye'ye inerken solda kalan sıra (yol normalinin + yanı), yan -1: karşısı.
// Caddeye araba konmaz: trafik ve park yeri yaya yolunu atlar, araçları yayaMi durdurur (araclar/carsi-dene.mjs denetler).
import * as THREE from './lib/three.module.js';
import { carsiCopCiz, carsiDolapCiz, carsiMasaCiz, esyaGeo } from './sokak-esya.js';

export const CADDE = { yaya: 2.6, bordur: 0.16, desen: 18 }; // yan kaldırım eni, bordür eni, desenin tekrar boyu (m)
const KAVSAKLAR = [235, 142, 102]; // araç yolunun caddeyi kestiği yerler (babalar bunların iki yanına dizilir)

// a, b: tabelanın iki ucu (s, sokaktan bakınca soldan sağa); y: kaldırımdan yükseklik; h: boy; yaz: [yazı, renk, boy oranı]
// cik: tente (çıkma, m). harf: harfler alt alta. dik: [s, d0, d1] sokağa dik levha (eksenden d0-d1 m, iki yüzü yazılı).
// kose: [[s, o], [s, o]] cepheden bağımsız yüz (o: eksenden, + sol sıra): kulübe; yasla ile köşe binasının yan duvarı.
const TABELALAR = [
  // --- sol ---
  { yan: 1, a: 229.4, b: 223.5, y: 3.15, h: 1.35, zemin: '#eef2ef', kutu: '#2f8f86', yaz: [['KVK', '#ffffff', 0.55], ['SATIŞ YETKİLİ BAYİİ · ORAL İLETİŞİM', '#ffffff', 0.17]] },
  { yan: 1, a: 229.2, b: 223.8, y: 2.62, h: 0.46, cik: 0.9, zemin: '#7b2230', yaz: [['ORAL İLETİŞİM', '#ffffff', 0.6]] },
  { yan: 1, a: 222.6, b: 219.1, y: 3.05, h: 0.58, zemin: '#efece4', yaz: [['OKAY KUNDURA', '#26211d', 0.55]] },
  { yan: 1, a: 218.8, b: 211.0, y: 3.05, h: 0.95, zemin: '#f4f5f1', yaz: [['ETİKET SHOP', '#2747a8', 0.6]] },
  { yan: 1, a: 218.8, b: 211.0, y: 4.1, h: 2.2, zemin: '#cfe0e4', zemin2: '#f0dcae', yaz: [['ETİKET SHOP', '#3f7d46', 0.2]] },
  { yan: 1, a: 205.4, b: 201.0, y: 3.05, h: 0.8, zemin: '#c22a2a', yaz: [['KIRTASİYE', '#ffffff', 0.55]] },
  { yan: 1, a: 200.7, b: 197.0, y: 3.05, h: 0.8, zemin: '#d8232a', yaz: [['VODAFONE', '#ffffff', 0.5]] },
  { yan: 1, a: 196.6, b: 191.8, y: 3.05, h: 1.05, zemin: '#c3201f', yaz: [['RESTAURANT', '#ffd447', 0.42], ['Meşhur Hasan Usta', '#ffffff', 0.3]] },
  { yan: 1, a: 191.2, b: 185.1, y: 2.95, h: 1.05, zemin: '#2f7d3c', yaz: [['DİYARBAKIR', '#ffffff', 0.42], ['DAĞKAPI CİĞERCİSİ', '#ffd9cf', 0.32]] },
  { yan: 1, a: 189.8, b: 185.3, y: 4.1, h: 0.85, zemin: '#f5f3ee', yaz: [['İSTOÇ CAFE', '#c2243c', 0.44], ['OKEY SALONU', '#1f1f22', 0.28]] },
  { yan: 1, a: 189.6, b: 185.5, y: 6.85, h: 0.75, zemin: '#f5f3ee', yaz: [['İSTOÇ CAFE', '#c2243c', 0.44], ['OKEY SALONU', '#1f1f22', 0.28]] },
  { yan: 1, a: 184.4, b: 179.4, y: 2.95, h: 0.9, zemin: '#17181a', yaz: [['VİP', '#e6d23a', 0.6]] },
  { yan: 1, a: 177.2, b: 173.6, y: 2.95, h: 1.05, zemin: '#1b1a18', yaz: [['FURKAN', '#e8c65a', 0.4], ['İLETİŞİM', '#e8c65a', 0.36]] },
  { yan: 1, a: 177.0, b: 174.6, y: 4.1, h: 2.7, zemin: '#9dc043', zemin2: '#e9e4d2', yaz: [['HACIOĞLU', '#23502a', 0.12], ['KEBAP SALONU', '#23502a', 0.07]] },
  { yan: 1, a: 173.2, b: 167.4, y: 2.95, h: 1.0, zemin: '#20382a', yaz: [['HACIOĞLU', '#79b64a', 0.45], ['KEBAP · PİDE · LAHMACUN', '#f0ead8', 0.22]] },
  { yan: 1, a: 165.6, b: 157.8, y: 2.95, h: 1.0, zemin: '#2c5a34', yaz: [['URFA YÖRESİ', '#f0b13a', 0.36], ['BAKLAVALARI', '#f0b13a', 0.36]] },
  // 102 kavşağı ile 142'deki sokak arası
  { yan: 1, a: 136.9, b: 132.7, y: 2.6, h: 0.9, cik: 1.3, zemin: '#e6e1d2', yaz: [['CAN TERTİP & İLETİŞİM', '#3a3c3e', 0.38]] },
  { yan: 1, a: 136.9, b: 132.7, y: 3.75, h: 1.3, zemin: '#dfe6ea', yaz: [['CAN TERTİP', '#8496a1', 0.4]] },
  { yan: 1, a: 132.4, b: 128.4, y: 2.6, h: 0.7, cik: 1.1, zemin: '#dfe2da', yaz: [['ASLI BAHARAT', '#5f7f8a', 0.45]] },
  { yan: 1, a: 132.4, b: 128.4, y: 3.6, h: 1.3, zemin: '#c5d2d4', yaz: [['BAHARAT', '#73898f', 0.32], ['AKTAR', '#73898f', 0.32]] },
  { yan: 1, a: 127.6, b: 121.4, y: 3.05, h: 1.2, zemin: '#2a323c', yaz: [['CAFE BALAT', '#e2a63c', 0.6]] },
  { yan: 1, a: 127.6, b: 124.6, y: 6.5, h: 1.0, zemin: '#1f2630', yaz: [['Cafe Balat', '#f0eee6', 0.55]] },
  { yan: 1, a: 120.4, b: 117.1, y: 3.0, h: 0.75, zemin: '#d8232a', yaz: [['VODAFONE', '#ffffff', 0.5]] },
  { yan: 1, a: 116.4, b: 115.0, y: 2.95, h: 0.8, zemin: '#efeee9', yaz: [['LTC', '#1d1d1f', 0.62]] },
  { yan: 1, a: 114.8, b: 113.2, y: 2.95, h: 0.7, zemin: '#1d1a17', yaz: [['HARBİ', '#f0b42a', 0.42], ['CİĞER', '#f0b42a', 0.42]] },
  { yan: 1, a: 112.6, b: 108.1, y: 3.0, h: 0.8, zemin: '#f0efea', yaz: [['KÖŞE BERBER', '#2a2b2d', 0.55]] },
  { kose: [[107.75, 8.3], [107.75, 13.8]], yasla: true, y: 3.0, h: 0.8, zemin: '#f0efea', yaz: [['KÖŞE BERBER', '#2a2b2d', 0.55]] },
  // 102 kavşağından Belediye ucuna
  { yan: 1, a: 96.8, b: 88.0, y: 3.0, h: 0.95, zemin: '#1b1a17', yaz: [['KÜMEŞÇİ DÖNER', '#f2c21c', 0.66]] },
  { yan: 1, a: 96.8, b: 88.0, y: 2.45, h: 0.5, zemin: '#f0c62a', yaz: [['ŞOK KAMPANYA', '#c3202a', 0.62]] },
  { kose: [[97.3, 15.6], [97.3, 8.2]], yasla: true, y: 3.0, h: 0.95, zemin: '#1b1a17', yaz: [['KÜMEŞÇİ DÖNER', '#f2c21c', 0.66]] },
  { yan: 1, dik: [96.9, 6.25, 7.15], y: 4.3, h: 5.4, harf: true, zemin: '#e9ecec', yaz: [['KÜMEŞÇİ', '#d8412c', 0.92]] },
  { yan: 1, a: 82.6, b: 78.0, y: 3.0, h: 0.85, zemin: '#1a1716', yaz: [['ROJHAT DÖNER', '#ee8a2a', 0.58]] },
  { yan: 1, a: 82.6, b: 78.6, y: 4.1, h: 3.0, zemin: '#8f2a18', zemin2: '#e08a2c', yaz: [['ROJHAT', '#fff3d8', 0.16], ['Döner Bizim İşimiz', '#ffffff', 0.09]] },
  { yan: 1, a: 76.9, b: 70.0, y: 3.95, h: 1.4, zemin: '#f3efe2', yaz: [['YENİ URFA', '#2c6b3c', 0.46], ['KEBAP SALONU', '#c3283c', 0.2]] },
  { yan: 1, a: 69.2, b: 61.5, y: 3.95, h: 1.9, zemin: '#e4ddd0', yaz: [['YENİ URFA', '#1f8a55', 0.4], ['KEBAP SALONU', '#1f8a55', 0.36]] },
  { yan: 1, a: 69.2, b: 61.5, y: 2.6, h: 0.9, cik: 1.4, zemin: '#e6dcc6', yaz: [['YENİ URFA KEBAP SALONU', '#b5482f', 0.36]] },
  { yan: 1, a: 60.8, b: 54.0, y: 3.75, h: 1.35, zemin: '#1b1718', yaz: [['CHICKY', '#e0203c', 0.62], ['DOĞUBAYAZIT', '#f0eee8', 0.16]] },
  { yan: 1, a: 60.8, b: 54.0, y: 2.75, h: 0.6, cik: 0.9, zemin: '#c21f2c', yaz: [['DÖNER', '#ffffff', 0.45]] },
  { yan: 1, a: 53.4, b: 52.7, y: 0.5, h: 3.1, harf: true, zemin: '#7a3d22', yaz: [['KUAFÖR', '#f4efe6', 0.9]] },
  { yan: 1, a: 52.4, b: 47.0, y: 3.8, h: 1.5, zemin: '#5f727b', yaz: [['salon fırat', '#e7c53a', 0.5], ['KUAFÖR', '#1d1e20', 0.18]] },
  { yan: 1, a: 52.0, b: 48.4, y: 1.5, h: 0.6, zemin: '#27312f', yaz: [['Zorla Güzellik Olur!', '#d7d93a', 0.7]] },
  { yan: 1, a: 45.8, b: 40.6, y: 2.75, h: 0.75, cik: 1.3, zemin: '#f2efe6', yaz: [['DOĞU ET PAZARI', '#c5303a', 0.4]] },
  { yan: 1, a: 45.2, b: 42.4, y: 1.6, h: 0.75, zemin: '#33302e', yaz: [['DOĞU ET', '#d9333b', 0.42], ['PAZARI', '#d9333b', 0.36]] },
  { yan: 1, a: 39.8, b: 33.8, y: 2.65, h: 0.95, cik: 1.3, zemin: '#d4575c', yaz: [['YILDIZ TERTİP İLETİŞİM', '#ffffff', 0.42]] },
  { yan: 1, a: 38.2, b: 35.4, y: 1.55, h: 0.8, zemin: '#26282a', yaz: [['YILDIZ TERTİP', '#d9dcd9', 0.34], ['ASKERİ MALZEME', '#d9dcd9', 0.34]] },
  { yan: 1, a: 33.0, b: 28.6, y: 2.75, h: 0.9, cik: 1.3, zemin: '#c4303c', yaz: [['ALPIN Outdoor Shop', '#f3ad48', 0.42]] },
  { yan: 1, a: 32.9, b: 31.0, y: 1.75, h: 0.7, zemin: '#241a18', yaz: [['ALPIN', '#e08a2c', 0.62]] },
  { yan: 1, a: 30.7, b: 28.6, y: 0.8, h: 1.7, zemin: '#2a2523', yaz: [['OUTDOOR', '#e08a2c', 0.26], ['Mount Ararat', '#f0f0ec', 0.22], ['Adventure', '#f0f0ec', 0.17]] },
  { yan: 1, a: 27.6, b: 23.6, y: 1.7, h: 0.9, zemin: '#36362f', yaz: [['DONDERLER', '#cbb98a', 0.42], ['TİCARET', '#cbb98a', 0.34]] },
  { yan: 1, a: 23.2, b: 19.9, y: 2.85, h: 0.55, cik: 0.9, zemin: '#2c6fae', yaz: [['YENİ SEZON', '#ffffff', 0.5]] },
  // --- sağ ---
  { yan: -1, a: 225.6, b: 229.8, y: 3.05, h: 0.8, zemin: '#e8e2cb', yaz: [['AĞRI DOĞUŞ', '#233f8c', 0.46], ['İSTANBUL', '#a02a2a', 0.28]] },
  { yan: -1, a: 220.4, b: 225.3, y: 3.05, h: 0.95, zemin: '#1d1d1f', yaz: [['SPOR GİYİM', '#f2f2ee', 0.48], ['Sports Store', '#cfcfc9', 0.24]] },
  { yan: -1, a: 214.2, b: 219.5, y: 4.15, h: 1.35, zemin: '#23251f', yaz: [['Şehri Adımla', '#dede3c', 0.44], ['AYAKKABI', '#f0f0ea', 0.17]] },
  { yan: -1, a: 215.4, b: 219.5, y: 3.05, h: 0.85, zemin: '#b82b35', yaz: [['CLASS-MEN', '#ffffff', 0.5]] },
  { yan: -1, a: 210.0, b: 214.0, y: 4.15, h: 1.1, zemin: '#f0eee6', yaz: [['CLASS-MEN', '#d8a32a', 0.42], ['SPOR GİYİM', '#26262a', 0.26]] },
  { yan: -1, a: 196.3, b: 202.0, y: 3.0, h: 1.9, zemin: '#ece7dc', yaz: [['AHMET ÇOKTİN', '#a8843c', 0.3], ['KUYUMCULUK', '#a8843c', 0.14]] },
  { yan: -1, a: 189.5, b: 196.0, y: 3.0, h: 1.15, zemin: '#f3f3f1', yaz: [['NAZAR ZÜCCACİYE', '#28307e', 0.55]] },
  { yan: -1, a: 184.7, b: 188.8, y: 3.0, h: 0.85, zemin: '#191816', yaz: [['KOMBİN', '#e0a52c', 0.6]] },
  { yan: -1, a: 184.7, b: 188.8, y: 4.0, h: 2.1, zemin: '#30504f', zemin2: '#1d2a2b', yaz: [['KOMBİN', '#d9dc4a', 0.24]] },
  { yan: -1, a: 181.5, b: 184.3, y: 3.05, h: 0.8, zemin: '#8f2a2a', yaz: [['NOBEL', '#ffffff', 0.4], ['KIRAATHANESİ', '#ffffff', 0.26]] },
  // s 153'ten 102 kavşağına
  { yan: -1, a: 146.4, b: 152.6, y: 3.0, h: 0.8, zemin: '#1a1a1b', yaz: [['LEKE GİYİM', '#f2f2ef', 0.62]] },
  { yan: -1, a: 146.4, b: 152.6, y: 4.05, h: 1.3, zemin: '#1d1b1a', yaz: [['BTL SİGORTA', '#e9e4da', 0.4], ['SAĞLIK · KONUT · TRAFİK', '#cfd3cf', 0.16]] },
  { yan: -1, a: 133.6, b: 145.2, y: 2.95, h: 1.0, zemin: '#ece7dc', yaz: [['HOTEL ERZURUM', '#c8772c', 0.74]] },
  { yan: -1, dik: [145.4, 5.9, 6.75], y: 4.3, h: 6.6, harf: true, zemin: '#3a7fa6', yaz: [['HOTEL ERZURUM', '#f0a052', 0.94]] },
  { yan: -1, a: 127.0, b: 130.6, y: 2.75, h: 0.55, zemin: '#1c1c1d', yaz: [['KARACA', '#e6e6e2', 0.6]] },
  { yan: -1, a: 120.0, b: 125.6, y: 3.0, h: 0.95, zemin: '#2b2d30', yaz: [['NAZAR GİYİM', '#f4f4f2', 0.62]] },
  { yan: -1, a: 116.3, b: 119.3, y: 3.0, h: 1.25, zemin: '#17181a', yaz: [['HİKMET USTA', '#ffffff', 0.38], ['Sıcak Tatlı Durağı', '#e8e4da', 0.24]] },
  { yan: -1, a: 113.4, b: 116.1, y: 3.0, h: 0.9, zemin: '#8f1d22', yaz: [['ROJ DÖNER', '#f0c23a', 0.55]] },
  { yan: -1, a: 108.3, b: 112.7, y: 3.0, h: 0.8, zemin: '#3a2a2c', yaz: [['SPOR GİYİM', '#e0584e', 0.6]] },
  { yan: -1, dik: [112.9, 5.4, 6.5], y: 3.6, h: 1.2, zemin: '#c2255c', yaz: [['ROJ', '#f7c948', 0.4], ['DÖNER', '#ffffff', 0.32]] },
  // 102 kavşağından Belediye ucuna
  { yan: -1, a: 90.0, b: 96.8, y: 3.0, h: 0.95, zemin: '#191818', yaz: [['MURAT BUDAK', '#e2672c', 0.62]] },
  { kose: [[97.3, -8.3], [97.3, -14.6]], yasla: true, y: 3.0, h: 0.95, zemin: '#191818', yaz: [['MURAT BUDAK', '#e2672c', 0.62]] },
  { yan: -1, a: 90.0, b: 96.8, y: 2.45, h: 0.5, cik: 0.9, zemin: '#c23038', yaz: [['BARBER SHOP', '#ffffff', 0.5]] },
  { yan: -1, dik: [89.0, 5.9, 6.9], y: 3.6, h: 3.9, harf: true, zemin: '#2a211f', yaz: [['KUAFÖR BERAT', '#e6d8c2', 0.94]] },
  { yan: -1, a: 80.7, b: 86.4, y: 3.75, h: 0.8, zemin: '#2b2d30', yaz: [['SALON BERAT', '#f3f1ea', 0.66]] },
  { yan: -1, a: 72.8, b: 79.7, y: 2.95, h: 1.3, zemin: '#b5182c', yaz: [['Çiğköfteci', '#ffffff', 0.58]] },
  { yan: -1, a: 73.3, b: 75.9, y: 1.3, h: 1.0, zemin: '#c62a2f', yaz: [['+%50', '#f5d33a', 0.44], ['BEDAVA', '#ffffff', 0.28]] },
  { yan: -1, a: 63.8, b: 68.4, y: 2.85, h: 0.7, zemin: '#2b211d', yaz: [['AKTAŞ ELEKTRONİK', '#b9d13a', 0.6]] },
  { yan: -1, a: 68.6, b: 71.9, y: 3.0, h: 1.0, zemin: '#f2f4f5', yaz: [['AKTAŞ', '#25479b', 0.46], ['ELEKTRONİK', '#e07a2a', 0.3]] },
  { yan: -1, a: 63.8, b: 70.4, y: 4.25, h: 2.3, zemin: '#3c474a', yaz: [['VEGAS', '#d5dcdc', 0.46], ['PLAYSTATION', '#c9d0d0', 0.15]] },
  { yan: -1, a: 55.0, b: 62.9, y: 3.0, h: 1.2, zemin: '#17181a', yaz: [['CAZADOR', '#f3f3f0', 0.66]] },
  { yan: -1, a: 50.7, b: 54.1, y: 2.95, h: 0.8, zemin: '#f3f4f2', yaz: [['TURKCELL', '#21409a', 0.55]] },
  { yan: -1, a: 46.8, b: 54.0, y: 4.0, h: 1.1, zemin: '#6d7578', yaz: [['HAYAL CAFE', '#e9efef', 0.72]] },
  { kose: [[21.6, -10.6], [21.6, -15.4]], yasla: true, y: 12.4, h: 1.7, zemin: '#d9d7d0', yaz: [['DOĞUŞ', '#2c2f34', 0.42], ['HOTEL', '#2c2f34', 0.3]] },
  // Belediye ucundaki kavşakta duran taksi kulübesi (damalı): dört yüz ve saçağı
  ...[[[94.1, 0.4], [94.1, 2.5]], [[96.2, 2.5], [96.2, 0.4]], [[96.2, 0.4], [94.1, 0.4]], [[94.1, 2.5], [96.2, 2.5]]].flatMap((q) => {
    const kose = q.map(([s, o]) => [s, o - 2.1]);
    return [{ kose, y: 0.08, h: 1.05, dama: true, zemin: '#d6da2e', yaz: [['CADDE TAKSİ', '#1b1c18', 0.3]] }, { kose, y: 2.2, h: 0.42, zemin: '#26280f', yaz: [['CADDE TAKSİ', '#e8ea4a', 0.62]] }];
  }),
];

// Dükkân önündeki eşya (s, cepheden uzaklık m)
const ASKILAR = [[1, 217.6, 0.75], [1, 215.2, 0.75], [1, 212.6, 0.75], [-1, 223.8, 0.75], [-1, 218.4, 0.7], [-1, 216.6, 0.7], [-1, 187.6, 0.8], [-1, 185.8, 0.8],
  [1, 22.4, 0.8], [1, 26.2, 0.8], [1, 38.8, 0.8], [1, 34.8, 0.8], [-1, 151.4, 0.8], [-1, 148.2, 0.8], [-1, 138.6, 0.8], [-1, 136.4, 0.8], [-1, 123.4, 0.8], [-1, 110.4, 0.9]];
const MANKENLER = [[1, 218.6, 0.6], [1, 213.9, 0.6], [1, 211.4, 0.6], [-1, 224.9, 0.6], [-1, 222.4, 0.6], [-1, 220.9, 0.6], [-1, 214.9, 0.6], [-1, 188.7, 0.6], [-1, 184.9, 0.6],
  [1, 20.4, 0.6], [1, 21.3, 0.6], [1, 23.6, 0.6], [1, 36.8, 0.6], [-1, 152.4, 0.6], [-1, 149.8, 0.6], [-1, 146.9, 0.6], [-1, 140.2, 0.6], [-1, 135.0, 0.6], [-1, 125.0, 0.6], [-1, 121.8, 0.6], [-1, 120.8, 0.6], [-1, 112.2, 0.6], [-1, 109.0, 0.6]];
const KULUBE = [95.15, -0.65]; // Cadde Taksi kulübesi: s, eksenden uzaklık
const AGACLAR = [[1, 176.0], [1, 114.6]]; // Hacıoğlu'nun ve Harbi Ciğer'in önündeki ağaçlar
// Tek ağda toplanan eşya: [tür, yan, s]. cop: ayaklı çöp kutusu, dolap: elektrik dolabı (bordür yanı); masa: lokanta masası (cephe önü)
const ESYA = [['cop', 1, 24.6], ['cop', 1, 41.6], ['cop', 1, 86.0], ['cop', 1, 130.4], ['cop', 1, 172.6], ['cop', 1, 208.0], ['cop', -1, 48.4], ['cop', -1, 74.0], ['cop', -1, 119.6], ['cop', -1, 158.4], ['cop', -1, 199.0], ['cop', -1, 226.0],
  ['dolap', 1, 55.0], ['dolap', 1, 123.6], ['dolap', -1, 131.0], ['dolap', -1, 193.4],
  ['masa', 1, 62.8], ['masa', 1, 65.6], ['masa', 1, 71.4], ['masa', 1, 74.2], ['masa', -1, 48.6], ['masa', 1, 189.0], ['masa', 1, 186.6], ['masa', -1, 183.0]];
export const ESYA_SAYI = ESYA.length + 1; // kulübeyle (araclar/carsi-dene.mjs hepsi yerinde mi diye bakar)

// ---------- döşeme dokusu ----------
// Koyu kesme taş üstünde açık renk yelpaze kemerler; yanlarda bordür, su oluğu ve halka desenli kaldırım.
export function carsiDosemeDokusu(en, mobil = false) {
  const olcek = mobil ? 38 : 75, W = Math.round(en * olcek), H = Math.round(CADDE.desen * olcek);
  const t = document.createElement('canvas');
  t.width = W; t.height = H;
  const c = t.getContext('2d'), D = CADDE.desen, y0 = CADDE.yaya, y1 = en - CADDE.yaya;
  let tohum = 7;
  const rnd = () => ((tohum = (tohum * 16807) % 2147483647) / 2147483647);
  c.scale(olcek, olcek);
  // taş taş: her taş kendi tonunda (0,12 m)
  const taslar = (x0, x1, renk, oyna) => {
    c.fillStyle = renk; c.fillRect(x0, 0, x1 - x0, D);
    for (let y = 0, s = 0; y < D - 0.01; y += 0.12, s++) for (let x = x0 - (s % 2) * 0.06; x < x1; x += 0.12) {
      const k = rnd();
      c.fillStyle = k < 0.5 ? `rgba(0,0,0,${(0.5 - k) * oyna})` : `rgba(255,255,255,${(k - 0.5) * oyna * 0.7})`;
      c.fillRect(x + 0.008, y + 0.008, 0.104, 0.104);
    }
  };
  taslar(0, en, '#505254', 0.3);
  // halka: merkezin çevresinde r0–r1 arası açık taş, taşlar kemeri izler
  const halka = (mx, my, r0, r1, renk, bas, son) => {
    c.fillStyle = renk;
    c.beginPath(); c.arc(mx, my, r1, bas, son); c.arc(mx, my, Math.max(0.001, r0), son, bas, true); c.closePath(); c.fill();
    if (mobil) return;
    c.strokeStyle = 'rgba(70,68,62,0.5)'; c.lineWidth = 0.014;
    for (let r = r0; r <= r1 + 0.001; r += 0.14) { c.beginPath(); c.arc(mx, my, Math.max(0.01, r), bas, son); c.stroke(); }
    for (let r = r0, s = 0; r < r1 - 0.05; r += 0.14, s++) {
      const n = Math.max(6, Math.floor(((son - bas) * (r + 0.07)) / 0.15));
      c.beginPath();
      for (let i = 0; i < n; i++) { const a = bas + ((i + (s % 2) * 0.5) / n) * (son - bas); c.moveTo(mx + Math.cos(a) * r, my + Math.sin(a) * r); c.lineTo(mx + Math.cos(a) * (r + 0.14), my + Math.sin(a) * (r + 0.14)); }
      c.stroke();
    }
  };
  const ACIK = '#aba492', KOYU = '#4d4f51';
  c.save();
  c.beginPath(); c.rect(y0, 0, y1 - y0, D); c.clip();
  // yelpazeler iki kenardan sırayla çıkar; sonraki öncekinin üstüne biner (desen D boyunca dikişsiz tekrar eder). Videoda iki tür
  // var: içi açık, ortasında koyu kuşak olan geniş yelpaze ve içi koyu, kenarında ince açık kuşak olan yelpaze.
  for (const kay of [-D, 0, D]) for (const [mx, my, sol, koyuTur] of [[y0, D * 0.125, true, false], [y1, D * 0.375, false, true], [y1, D * 0.625, false, false], [y0, D * 0.875, true, true]]) {
    const a = sol ? -Math.PI / 2 : Math.PI / 2, b = a + Math.PI, m = my + kay;
    if (koyuTur) { halka(mx, m, 0, 5.9, KOYU, a, b); halka(mx, m, 5.0, 5.6, ACIK, a, b); continue; }
    halka(mx, m, 0, 7.6, KOYU, a, b);
    halka(mx, m, 4.4, 7.1, ACIK, a, b);
    halka(mx, m, 0, 3.7, ACIK, a, b);
  }
  c.restore();
  // kaldırımlar: açık halkalar, bordür boyunca açık çizgi, bordür ve su oluğu
  for (const sol of [true, false]) {
    const x0 = sol ? 0 : y1, x1 = sol ? y0 : en, bx = sol ? y0 - CADDE.bordur : y1;
    c.save(); c.beginPath(); c.rect(x0, 0, x1 - x0, D); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.05)'; c.fillRect(x0, 0, x1 - x0, D);
    for (let k = -1; k <= 4; k++) {
      const m = (k + 0.5) * (D / 4), mx = sol ? 0 : en, a = sol ? -Math.PI / 2 : Math.PI / 2;
      halka(mx, m, 1.42, 1.85, '#9f9988', a, a + Math.PI);
      halka(mx, m, 0.85, 1.12, '#9f9988', a, a + Math.PI);
      halka(mx, m, 0, 0.55, '#9f9988', a, a + Math.PI);
    }
    c.restore();
    c.fillStyle = '#a3a098'; c.fillRect(sol ? bx - 0.24 : bx + CADDE.bordur + 0.12, 0, 0.12, D);
    c.fillStyle = '#8d8e8c'; c.fillRect(bx, 0, CADDE.bordur, D);
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillRect(sol ? bx + CADDE.bordur : bx - 0.035, 0, 0.035, D);
    c.fillStyle = '#7d7f7e'; c.fillRect(sol ? y0 + 0.035 : y1 - 0.255, 0, 0.22, D);
    c.fillStyle = 'rgba(0,0,0,0.35)';
    for (let y = 0; y < D; y += 0.75) c.fillRect(bx, y, CADDE.bordur, 0.012);
  }
  const map = new THREE.CanvasTexture(t);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapT = THREE.RepeatWrapping; map.anisotropy = mobil ? 4 : 8;
  return map;
}

// ---------- donatı geometrileri ([geometri, renk] parçaları; sokak.js parcalariBirlestir ile birleşir) ----------
// Eğri direk: kalın koyu gövde, caddeye uzanan yay, yanında kısa dikme ve turuncu saray silueti.
export function carsiDirekParcalari() {
  const K = '#3d464c', yay = new THREE.CatmullRomCurve3([[0, 2.2, 0.05], [0, 4.2, -0.12], [0, 5.7, 0.1], [0, 6.8, 0.85], [0, 7.25, 2.0]].map((v) => new THREE.Vector3(...v)));
  const siluet = new THREE.Shape([[-0.5, 0], [0.5, 0], [0.46, 0.1], [0.32, 0.12], [0.3, 0.27], [0.2, 0.36], [0.1, 0.27], [0.06, 0.16], [-0.08, 0.16], [-0.1, 0.33], [-0.16, 0.42], [-0.22, 0.33], [-0.24, 0.14], [-0.46, 0.1]].map((v) => new THREE.Vector2(...v)));
  return [
    [new THREE.BoxGeometry(0.56, 0.1, 0.56).translate(0, 0.05, 0), '#2b3033'],
    [new THREE.CylinderGeometry(0.2, 0.21, 1.95, 10).translate(0, 1.07, 0), K],
    [new THREE.CylinderGeometry(0.225, 0.225, 0.07, 10).translate(0, 2.03, 0), '#2b3033'],
    [new THREE.TubeGeometry(yay, 12, 0.055, 5), K],
    [new THREE.CylinderGeometry(0.05, 0.07, 2.5, 6).translate(0, 3.5, 0.34), K],
    [new THREE.BoxGeometry(0.02, 1.7, 0.26).translate(0, 3.55, 0.17), '#8a7440'],
    [new THREE.ExtrudeGeometry(siluet, { depth: 0.04, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-0.02, 4.75, 0.34), '#d98a1f'],
    [new THREE.BoxGeometry(0.2, 0.07, 0.6).translate(0, 7.27, 2.2), '#2c2f32'],
  ];
}
export const carsiLambaBasi = () => new THREE.BoxGeometry(0.16, 0.04, 0.5).translate(0, 7.22, 2.2);
// Direğin gece yanan süsleri (Harun'un gece videosu): kolun altında mavi-beyaz kar tanesi, turuncu saray silueti, onun altında açılan altın kafes.
// Tek çizim; adında 'lamba' geçtiği için zaman.js akşam yakar. Renkler dört pikselli dokudan (parlayan renk zaman.js'in sıcak ışığına göre dengeli).
let susYer = []; // carsiYerlesim'in koyduğu direkler [x, y, z, yön]
function carsiSusAgi() {
  const yer = susYer; susYer = []; if (!yer.length) return null;
  const p = [], n = [], u = [], dort = (k, a, b, c, d) => { for (const [y, z] of [a, b, c, a, c, d]) { p.push(x0, y, z); n.push(1, 0, 0); u.push((k + 0.5) / 4, 0.5); } }; let x0 = 0;
  const cizgi = (k, a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, y = (-(b[1] - a[1]) / l) * w, z = ((b[0] - a[0]) / l) * w; dort(k, [a[0] - y, a[1] - z], [a[0] + y, a[1] + z], [b[0] + y, b[1] + z], [b[0] - y, b[1] - z]); };
  for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3 + Math.PI / 6, yon = (t, q) => [5.62 + Math.cos(t) * q, 0.68 + Math.sin(t) * q], dal = (q, d, l) => { const m = yon(a, q), t = a + d; return [m, [m[0] + Math.cos(t) * l, m[1] + Math.sin(t) * l]]; }; cizgi(0, yon(a, 0.05), yon(a, 0.56), 0.018); for (const [q, l] of [[0.22, 0.13], [0.36, 0.17]]) for (const d of [0.85, -0.85]) cizgi(0, ...dal(q, d, l), 0.014); }
  const SIL = [[-0.5, 0], [0.5, 0], [0.46, 0.1], [0.32, 0.12], [0.3, 0.27], [0.2, 0.36], [0.1, 0.27], [0.06, 0.16], [-0.08, 0.16], [-0.1, 0.33], [-0.16, 0.42], [-0.22, 0.33], [-0.24, 0.14], [-0.46, 0.1]].map((v) => new THREE.Vector2(...v)), UC = THREE.ShapeUtils.triangulateShape(SIL, []);
  const yari = (t) => 0.05 + 0.25 * t ** 1.4, K = (t, y) => [2.35 + t * 2.3, 0.34 + y * yari(t)];
  for (x0 of [0.07, -0.07]) {
    for (const f of UC) for (const i of f) { p.push(x0 * 0.45, 4.75 + SIL[i].y, 0.34 - SIL[i].x); n.push(1, 0, 0); u.push(1.5 / 4, 0.5); }
    for (const y of [1, -1]) for (let i = 0; i < 6; i++) cizgi(2, K(i / 6, y), K((i + 1) / 6, y), 0.022); for (let i = 1; i < 7; i++) for (const y of [1, -1]) cizgi(2, K((i - 1) / 7 + 0.1, -y * 0.9), K(i / 7 + 0.1, y * 0.9), 0.009);
  }
  const doku = (R) => { const t = new THREE.DataTexture(new Uint8Array(R.flatMap(([a, b, c]) => { const h = new THREE.Color(a, b, c).getHex(); return [h >> 16, (h >> 8) & 255, h & 255, 255]; })), 4, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, map: doku([[0.72, 0.79, 0.86], [0.69, 0.25, 0.014], [0.55, 0.3, 0.05], [1, 1, 1]]), emissive: '#ffd9a0', emissiveIntensity: 0, emissiveMap: doku([[0.176, 0.38, 1], [0.8, 0.56, 0.11], [0.62, 0.5, 0.14], [0, 0, 0]]) });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  const ag = new THREE.InstancedMesh(g, m, yer.length), o = new THREE.Object3D(); ag.name = 'carsi_sus_lamba'; m.userData.outlineParameters = { visible: false };
  yer.forEach(([x, y, z, yon], i) => { o.position.set(x, y, z); o.rotation.y = yon; o.updateMatrix(); ag.setMatrixAt(i, o.matrix); }); return ag;
}

// Paslanmaz baba (0,75 m)
export function carsiBabaParcalari() {
  return [
    [new THREE.CylinderGeometry(0.2, 0.2, 0.03, 10).translate(0, 0.015, 0), '#6d6f70'],
    [new THREE.CylinderGeometry(0.11, 0.11, 0.72, 10).translate(0, 0.38, 0), '#8d9192'],
    [new THREE.CylinderGeometry(0.1, 0.11, 0.03, 10).translate(0, 0.755, 0), '#b4b8b9'],
  ];
}

// Taksi kulübesi, çöp kutusu, masa, dolap: dünya konumuyla tek listede (tek ağ, tek çizim)
const ESYA_CIZ = { cop: carsiCopCiz, dolap: carsiDolapCiz, masa: carsiMasaCiz };
export function carsiEsyaParcalari(yerler) {
  const P = [], G = {};
  for (const [tur, x, y, z, yon] of yerler) {
    const ek = (g, renk) => P.push([g.rotateY(yon).translate(x, y, z), renk]);
    if (ESYA_CIZ[tur]) ek((G[tur] ??= esyaGeo(ESYA_CIZ[tur])).clone(), null); // köşe rengi ve normali hazır
    else if (tur === 'kulube') { // 2,1 x 2,1 m; alt bant ve saçağın damalı yüzleri tabela atlasından
      ek(new THREE.BoxGeometry(2.08, 1.12, 2.08).translate(0, 0.58, 0), '#c9cd34');
      ek(new THREE.BoxGeometry(1.96, 1.08, 1.96).translate(0, 1.66, 0), '#28333a');
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ek(new THREE.BoxGeometry(0.14, 1.1, 0.14).translate(i * 0.97, 1.66, j * 0.97), '#d6da2e');
      ek(new THREE.BoxGeometry(2.08, 0.44, 2.08).translate(0, 2.4, 0), '#26280f');
      ek(new THREE.BoxGeometry(2.3, 0.07, 2.3).translate(0, 2.65, 0), '#d6da2e');
    }
  }
  return P;
}
// Yayanın ve arabanın içinden geçemeyeceği çarşı eşyası (ince-engel.js biçimi). Yerler carsiYerlesim'den: baba/aski/manken [x, y, z, yön], esya [tür, x, y, z, yön]
const KATI = { cop: [0.36, 0.26], dolap: [0.56, 0.33], masa: [0.98, 0.42], kulube: [1.06, 1.06] }; // yarı en, yarı boy
export const carsiKatilar = ({ baba = [], aski = [], manken = [], esya = [] }) => ({
  daire: [...baba.map(([x, , z]) => [x, z, 0.22]), ...manken.map(([x, , z]) => [x, z, 0.24])],
  kutu: [...aski.map(([x, , z, yon]) => [x, z, yon, 0.7, 0.28]), ...esya.filter(([tur]) => KATI[tur]).map(([tur, x, , z, yon]) => [x, z, yon, ...KATI[tur]])],
});
// ---------- cadde ölçüsü ve cephe ----------
// K: caddenin örnek noktaları { x, z, s, tx, tz, nx, nz }. s'deki nokta.
function noktaAl(K, s) {
  let i = 0; while (i < K.length - 2 && K[i + 1].s < s) i++;
  const A = K[i], B = K[i + 1], k = Math.max(0, Math.min(1, (s - A.s) / (B.s - A.s || 1)));
  return { x: A.x + (B.x - A.x) * k, z: A.z + (B.z - A.z) * k, s, nx: A.nx, nz: A.nz, tx: A.tx, tz: A.tz };
}
// eksenden cepheye uzaklık (bina yoksa null)
function cepheUzak(P, yan, icinde) {
  for (let d = 4; d < 15; d += 0.05) if (icinde(P.x + P.nx * yan * d, P.z + P.nz * yan * d)) return d;
  return null;
}

// Döner: { direk, baba, aski, manken, agac: [[x, y, z, yön], …], tabela: [{ T, A, B, kot, nx, nz }] }
export function carsiYerlesim(K, { genislik, kot, binaIcinde, uygun, binaKot }) {
  const L = K[K.length - 1].s, kenar = genislik / 2 - CADDE.yaya, cik = { direk: [], baba: [], aski: [], manken: [], agac: [], esya: [], tabela: [], eksik: [] };
  const koy = (liste, s, off, aci, ...on) => {
    const P = noktaAl(K, s), x = P.x + P.nx * off, z = P.z + P.nz * off;
    if (!uygun(x, z) || binaIcinde(x, z)) return false;
    liste.push([...on, x, kot(x, z), z, aci(P)]); return true;
  };
  const caddeye = (yan) => (P) => Math.atan2(-P.nx * yan, -P.nz * yan);
  for (let s = 12, i = 0; s < L - 8; s += 22, i++) {
    if (KAVSAKLAR.some((k) => Math.abs(k - s) < 7)) continue;
    const yan = i % 2 ? -1 : 1;
    koy(cik.direk, s, yan * (kenar + 0.45), caddeye(yan));
  }
  susYer = susYer.concat(cik.direk);
  const sira = (s) => { for (let b = 0; b < 4; b++) koy(cik.baba, s, (b / 3 - 0.5) * (kenar * 2 - 1.6), () => 0); };
  for (const k of KAVSAKLAR) { sira(k - 6.5); sira(k + 6.5); }
  sira(4); sira(L - 4);
  for (const [liste, yerler] of [[cik.aski, ASKILAR], [cik.manken, MANKENLER]]) for (const [yan, s, o] of yerler) {
    const d = cepheUzak(noktaAl(K, s), yan, binaIcinde);
    if (d !== null) koy(liste, s, yan * (d - o), caddeye(yan));
  }
  for (const [yan, s] of AGACLAR) koy(cik.agac, s, yan * (kenar + 0.95), () => s);
  for (const [tur, yan, s] of ESYA) {
    const d = tur === 'masa' ? cepheUzak(noktaAl(K, s), yan, binaIcinde) : kenar + (tur === 'dolap' ? 0.65 : 0.5);
    if (d !== null) koy(cik.esya, s, yan * (tur === 'masa' ? d - 1.25 : d), caddeye(yan), tur);
  }
  koy(cik.esya, KULUBE[0], KULUBE[1], caddeye(1), 'kulube');
  const nokta = ([s, o]) => { const P = noktaAl(K, s); return [P.x + P.nx * o, P.z + P.nz * o]; };
  for (const T of TABELALAR) {
    if (T.dik || T.kose) { // cepheye bağlı olmayan yüz: A solda, B sağda kalacak yönde bakar
      const [s, d0, d1] = T.dik ?? [], yuzler = T.kose ? [T.kose] : [[[s - 0.04, d0 * T.yan], [s - 0.04, d1 * T.yan]], [[s + 0.04, d1 * T.yan], [s + 0.04, d0 * T.yan]]].map((q) => (T.yan > 0 ? q : [q[1], q[0]]));
      for (const q of yuzler) {
        let A = nokta(q[0]), B = nokta(q[1]);
        const l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / l, nz = (B[0] - A[0]) / l;
        if (T.yasla) { // yan duvarı 2 m önden 2,5 m arkaya kadar arar, levhayı ona yaslar
          const duvar = (Q) => { for (let d = -2; d < 2.5; d += 0.05) if (binaIcinde(Q[0] - nx * d, Q[1] - nz * d)) return [Q[0] - nx * (d - 0.05), Q[1] - nz * (d - 0.05)]; return null; };
          A = duvar(A); B = duvar(B);
          if (!A || !B) { cik.eksik.push(T.yaz[0][0]); continue; }
        }
        cik.tabela.push({ T, A, B, kot: kot(...A), nx, nz, serbest: true });
      }
      continue;
    }
    // ortanın cephesi esas; ucu köşeden taşan tabela cephenin içine kayar
    const orta0 = (T.a + T.b) / 2, dOrta = cepheUzak(noktaAl(K, orta0), T.yan, binaIcinde);
    const uc = dOrta === null ? [] : [T.a, T.b].map((s0) => {
      for (let k = 0; k <= 0.7; k += 0.02) { const P = noktaAl(K, s0 + (orta0 - s0) * k), d = cepheUzak(P, T.yan, binaIcinde); if (d !== null && Math.abs(d - dOrta) < 0.6) return { P, d }; }
      return null;
    });
    if (!uc[0] || !uc[1]) { cik.eksik.push(T.yaz[0][0]); continue; }
    const [A, B] = uc.map(({ P, d }) => [P.x + P.nx * T.yan * d, P.z + P.nz * T.yan * d]), P = uc[0].P;
    const orta = [(A[0] + B[0]) / 2 + P.nx * T.yan * 0.6, (A[1] + B[1]) / 2 + P.nz * T.yan * 0.6];
    cik.tabela.push({ T, A, B, kot: binaKot(...orta) ?? kot(...A), nx: -P.nx * T.yan, nz: -P.nz * T.yan });
  }
  return cik;
}

// ---------- tabelalar: tek atlas, tek ağ ----------
export function carsiTabelaAgi(liste, malzemeYap, { mobil = false } = {}) {
  if (!liste.length || typeof document === 'undefined') return null;
  const W = mobil ? 1024 : 2048, H = W, t = document.createElement('canvas');
  t.width = W; t.height = H;
  const boy = liste.map(({ T, A, B, serbest }) => [serbest ? Math.hypot(B[0] - A[0], B[1] - A[1]) : Math.abs(T.a - T.b), T.h]), sira = liste.map((_, i) => i).sort((a, b) => boy[b][1] - boy[a][1]);
  let yer, ppm = mobil ? 64 : 128;
  // raflara dizer; sığmazsa çözünürlüğü düşürür (ilk 8 piksel düz beyaz: tabela kasasının yanları)
  for (; ppm > 12; ppm *= 0.94) {
    yer = []; let x = 8, y = 0, raf = 0, sigar = true;
    for (const i of sira) {
      const w = Math.min(W - 16, Math.ceil(boy[i][0] * ppm)), h = Math.ceil(boy[i][1] * ppm);
      if (x + w + 4 > W) { x = 8; y += raf + 4; raf = 0; }
      if (y + h > H) { sigar = false; break; }
      yer[i] = [x, y, w, h]; x += w + 4; raf = Math.max(raf, h);
    }
    if (sigar) break;
  }
  const c = t.getContext('2d');
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const P = [], N = [], C = [], U = [], I = [];
  liste.forEach(({ T, A, B, kot, nx, nz, serbest }, i) => {
    const [x, y, w, h] = yer[i];
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    if (T.zemin2) { const g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, T.zemin); g.addColorStop(1, T.zemin2); c.fillStyle = g; } else c.fillStyle = T.zemin;
    c.fillRect(x, y, w, h);
    if (T.kutu) { c.fillStyle = T.kutu; c.fillRect(x + w * 0.24, y + h * 0.06, w * 0.52, h * 0.88); }
    if (T.dama) { const q = h / 6; c.fillStyle = '#1b1c18'; for (let j = 0; j < 6; j++) for (let i = j % 2; i * q < w; i += 2) if (j < 1 || j > 4) c.fillRect(x + i * q, y + j * q, q, q); }
    if (T.harf) { // harfler alt alta; boşluk yarım harf yer tutar
      const [yazi, renk, oran] = T.yaz[0], pay = [...yazi].map((q) => (q === ' ' ? 0.5 : 1)), adim = (h * 0.96) / pay.reduce((a, q) => a + q, 0);
      c.font = `bold ${Math.min(adim * oran, w * 0.92)}px Arial, sans-serif`; c.fillStyle = renk;
      let q = y + h * 0.02; [...yazi].forEach((harf, j) => { c.fillText(harf, x + w / 2, q + adim * pay[j] * 0.54); q += adim * pay[j]; });
    }
    const top = T.harf ? 0 : T.yaz.reduce((a, q) => a + q[2] * 1.18, 0);
    let yy = y + h * (0.5 - top / 2);
    for (const [yazi, renk, oran] of T.harf ? [] : T.yaz) {
      let px = h * oran; const en = w * (T.kutu ? 0.48 : 0.9);
      c.font = `bold ${px}px Arial, sans-serif`;
      const g = c.measureText(yazi).width; if (g > en) { px *= en / g; c.font = `bold ${px}px Arial, sans-serif`; }
      c.fillStyle = renk; c.fillText(yazi, x + w / 2, yy + h * oran * 0.59);
      yy += h * oran * 1.18;
    }
    c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = Math.max(1, h * 0.03); c.strokeRect(x, y, w, h);
    c.restore();
    // kasa: ön yüz dokulu, yan, üst ve alt yüzler zemin renginde
    const o1 = T.yasla ? 0.28 : serbest ? 0.05 : T.cik ?? (T.h > 1.9 ? 0.45 : 0.28), // pano pencere pervazının önünde durur
       o0 = 0.02, y0 = kot + T.y, y1 = y0 + T.h, r = new THREE.Color(T.zemin).multiplyScalar(0.7);
    const n = (Q, o, yk) => [Q[0] + nx * o, yk, Q[1] + nz * o];
    const yuz = (k, nn, uv, renk) => {
      const b = P.length / 3;
      k.forEach((v, j) => { P.push(...v); N.push(...nn); C.push(renk.r, renk.g, renk.b); U.push(...uv[j]); });
      I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    const u0 = (x + 1) / W, u1 = (x + w - 1) / W, v0 = 1 - (y + h - 1) / H, v1 = 1 - (y + 1) / H, beyaz = new THREE.Color(1, 1, 1);
    const duz = Array(4).fill([3 / W, 0.5]), dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1;
    // tentede (cik) ön yüz eğik: üst kenar duvarda, alt kenar dışarıda
    const ust = T.cik ? 0.1 : o1;
    yuz([n(A, o1, y0), n(B, o1, y0), n(B, ust, y1), n(A, ust, y1)], T.cik ? [nx * 0.5, 0.86, nz * 0.5] : [nx, 0, nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], beyaz);
    if (!T.cik) {
      yuz([n(A, o0, y0), n(A, o1, y0), n(A, o1, y1), n(A, o0, y1)], [-dx / l, 0, -dz / l], duz, r);
      yuz([n(B, o1, y0), n(B, o0, y0), n(B, o0, y1), n(B, o1, y1)], [dx / l, 0, dz / l], duz, r);
      yuz([n(A, o1, y1), n(B, o1, y1), n(B, o0, y1), n(A, o0, y1)], [0, 1, 0], duz, r);
    }
    yuz([n(A, o0, y0), n(B, o0, y0), n(B, o1, y0), n(A, o1, y0)], [0, -1, 0], duz, r);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeBoundingSphere();
  const map = new THREE.CanvasTexture(t);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = mobil ? 4 : 8;
  const m = new THREE.Mesh(g, malzemeYap(map));
  m.name = 'carsi_tabela'; m.castShadow = !mobil; m.receiveShadow = true;
  const sus = carsiSusAgi(); if (sus) m.add(sus);
  return m;
}
