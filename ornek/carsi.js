// Yürüme çarşısı (yaya caddesi): dükkân tabelaları, eğik aydınlatma direkleri ve gece yanan süsleri, çelik babalar, askılar, öbür eşya.
// Döşemesi carsi-doseme.js'te, eşya çizimleri carsi-esya.js'te.
// Kaynak: Harun'un verdiği iki yürüyüş videosu (ciktilar/merkez/gercek/video ve video2). İlki s = 235 kavşağından (KVK köşesi)
// Belediye'ye doğru iner (235-147, kesinti, 146-106); ikincisi Belediye ucundan 102 kavşağına çıkar (s 19-98). İkisi 102'de
// buluşur (Kuaför Berat, Kümeşçi ve Köşe Berber ikisinde de görünür). Binalar tapu katı, uydu ve videodaki sırayla eşleştirildi;
// dükkân enleri yaklaşıktır. 235'in batısı ve gece görünüşü yeni videolardan (bazit-yeni v02 gündüz, v06 karlı gece, v10 drone);
// okunamayan tabelaya iş kolu yazıldı. s: caddenin başından (Belediye ucu) metre.
//   yan 1: Belediye'ye inerken solda kalan sıra (yol normalinin + yanı, kuzey), yan -1: karşısı.
// Caddeye araba konmaz: trafik ve park yeri yaya yolunu atlar, araçları yayaMi durdurur (araclar/carsi-dene.mjs denetler).
import * as THREE from './lib/three.module.js';
import { esyaGeo } from './sokak-esya.js';
import { OLCU } from './carsi-doseme.js';
import { CARSI_ESYA, CARSI_KATI } from './carsi-esya.js';
export { carsiDosemeDokusu, carsiDosemeSer } from './carsi-doseme.js';

export const CADDE = { yaya: 2.6, bordur: 0.16, desen: 18 }; // yan kaldırım eni, bordür eni, desenin tekrar boyu (m; öbür ilçenin çarşısı kullanır)

// a, b: tabelanın iki ucu (s, sokaktan bakınca soldan sağa); y: kaldırımdan yükseklik; h: boy; yaz: [yazı, renk, boy oranı]
// cik: tente (çıkma, m). harf: harfler alt alta. dik: [s, d0, d1] sokağa dik levha (eksenden d0-d1 m, iki yüzü yazılı).
// kose: [[s, o], [s, o]] cepheden bağımsız yüz (o: eksenden, + sol sıra): kulübe; yasla ile köşe binasının yan duvarı (2: önünde alçak komşu var, duvar yakından aranır).
// logo: [x, y, r, renk, göbek] yuvarlak arma ve serit: [x0, x1, y0, y1, renk] bant (levhanın eni ve boyu 0-1, y yukarıdan; r boya göre); yer: [x0, x1] yazının sığacağı aralık.
// yuvarlak: yuvarlak levha. isik: gece ışığının gücü (0 yanmaz); yoksa zeminden çıkar: açık zemin ışıklı kutu, koyu zeminde yalnız harfler yanar.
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
  { yan: 1, a: 176.9, b: 174.5, y: 4.1, h: 0.8, zemin: '#f3f6f8', serit: [[0.66, 1, 0, 1, '#3d7fb5']], yer: [0.03, 0.63], yaz: [['İLETİŞİM', '#2f5f93', 0.36]], isik: 1.1 },
  { yan: 1, a: 173.2, b: 167.4, y: 2.95, h: 1.0, zemin: '#15191a', logo: [0.09, 0.5, 0.44, '#f0f3ec', '#3f8a3a'], serit: [[0.17, 1, 0.74, 1, '#c2256a']], yer: [0.18, 0.98], yaz: [['HACIOĞLU', '#4cf23a', 0.56], ['KEBAP · PİDE · LAHMACUN', '#ffe3ee', 0.17]], isik: 1.3 },
  { yan: 1, a: 165.8, b: 162.9, y: 2.95, h: 1.15, zemin: '#2d2a20', yaz: [['URFA YÖRESİ', '#d9a63a', 0.36], ['BAKLAVALARI', '#d9a63a', 0.36]], isik: 0.25 },
  { yan: 1, a: 162.6, b: 156.7, y: 2.95, h: 1.25, zemin: '#161618', logo: [0.09, 0.5, 0.46, '#f4f3ef', '#c3281f'], serit: [[0.64, 1, 0.2, 0.44, '#f2d81e'], [0.6, 1, 0.6, 0.84, '#d8232a']], yer: [0.19, 0.62], yaz: [['ÖNCÜ', '#f2362c', 0.72]], isik: 1.35 },
  { yan: 1, a: 162.6, b: 156.7, y: 4.35, h: 1.75, zemin: '#1d1b1c', logo: [0.5, 0.5, 0.36, '#f4f1ec', '#c3281f'], yaz: [['', '#ffffff', 0.1]], isik: 1.1 },
  { yan: 1, a: 162.8, b: 156.5, y: 6.35, h: 3.4, zemin: '#a5231c', zemin2: '#f5c98a', serit: [[0, 1, 0.87, 1, '#e9ee1e'], [0.06, 0.3, 0.2, 0.24, '#f3d9c4'], [0.06, 0.24, 0.3, 0.33, '#f3d9c4'], [0.06, 0.27, 0.39, 0.42, '#f3d9c4']], yaz: [['', '#ffffff', 0.1]], isik: 1.2, arka: true }, // damdaki aydınlatmalı pano
  { yan: 1, a: 155.0, b: 147.2, y: 4.2, h: 2.3, zemin: '#8b8f8d', damla: '#e3e5e2', logo: [0.5, 0.52, 0.33, '#f2f3f0', '#33373a'], yaz: [['', '#ffffff', 0.1]], isik: 0.5 },
  { yan: 1, a: 155.0, b: 147.2, y: 3.0, h: 0.95, zemin: '#3d4240', yaz: [['PASTA · BÖREK · ÇAY', '#e9ecd2', 0.42]] },
  { yan: 1, dik: [185.0, 5.7, 6.8], y: 3.35, h: 1.1, zemin: '#5f141b', logo: [0.5, 0.42, 0.3, '#efd9da', '#5f141b'], yaz: [['', '#fff', 0.72], ['CAFE', '#f3dfe0', 0.16]] },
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
  { yan: -1, dik: [160.4, 5.5, 6.6], y: 3.2, h: 1.1, zemin: '#c51f32', yuvarlak: true, yaz: [['TATLI', '#ffffff', 0.2], ['PASTA', '#ffffff', 0.13]], isik: 1.3 },
  { yan: -1, a: 154.0, b: 162.6, y: 3.0, h: 1.0, zemin: '#20292c', yaz: [['PASTANE & CAFE', '#f1c65a', 0.46]] },
  { yan: -1, a: 165.8, b: 172.0, y: 3.0, h: 1.0, zemin: '#bf2430', yaz: [['ERKEK GİYİM', '#ffffff', 0.5]] }, { yan: -1, a: 173.4, b: 180.2, y: 3.0, h: 0.95, zemin: '#f1efe8', yaz: [['ÇEYİZ · TUHAFİYE', '#3b3f6b', 0.44]] },
  { yan: -1, a: 166.0, b: 170.4, y: 6.6, h: 0.85, zemin: '#1b2f4a', yaz: [['DİŞ KLİNİĞİ', '#e9f0f4', 0.46]] }, { yan: -1, a: 173.6, b: 177.4, y: 6.6, h: 0.8, zemin: '#17181a', yaz: [['AVUKAT', '#e2c77a', 0.5]] },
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
  // --- 235 kavşağının batısı (v02, v10): kuzey sıra ---
  { kose: [[241.1, 12.2], [241.1, 18.4]], yasla: true, y: 9.2, h: 2.1, zemin: '#b7bfcc', yaz: [['AKB', '#b28a2c', 0.5], ['GOLD', '#b28a2c', 0.2]], isik: 0.3 },
  { kose: [[271.1, -25.0], [271.1, -7.0]], yasla: 2, y: 4.1, h: 17.4, zemin: '#b98a6a', tugla: [6, 3], olcek: 0.12, isik: 0, yaz: [['', '#000000', 0.1]] }, // v10: yanı sıvasız kalmış yapı, tuğla dolgu ve beton çerçeve
  { yan: 1, a: 255.2, b: 241.8, y: 3.05, h: 1.0, zemin: '#15213a', yaz: [['AKB GOLD', '#dcb24a', 0.62]] },
  { yan: 1, a: 265.0, b: 256.6, y: 2.95, h: 0.85, zemin: '#2a55a0', yaz: [['TELEFON · AKSESUAR', '#ffffff', 0.44]] },
  { yan: 1, a: 282.0, b: 276.9, y: 2.95, h: 0.95, zemin: '#f1efe9', yaz: [['AYAKKABI', '#8c2323', 0.55]] }, { yan: 1, a: 276.6, b: 271.6, y: 2.95, h: 0.95, zemin: '#17181b', yaz: [['BAY GİYİM', '#f1f1ee', 0.55]] }, { yan: 1, a: 271.3, b: 266.6, y: 2.95, h: 0.95, zemin: '#8e2340', yaz: [['ÇEYİZ', '#f7e6c8', 0.55]] },
  { kose: [[283.4, 11.8], [283.4, 19.6]], yasla: 2, y: 18.6, h: 1.4, zemin: '#e9ebef', yaz: [['MİNA HOTEL', '#c2202a', 0.62]] },
  { yan: 1, a: 290.8, b: 284.1, y: 3.05, h: 1.0, zemin: '#a81f28', yaz: [['MİNA HOTEL', '#ffffff', 0.58]] },
  { yan: 1, a: 316.0, b: 310.4, y: 2.95, h: 1.0, zemin: '#1a1a1c', yaz: [['KUYUMCU', '#dcb24a', 0.56]] }, { yan: 1, a: 310.1, b: 304.6, y: 2.95, h: 0.95, zemin: '#f4f5f2', yaz: [['ECZANE', '#c4202a', 0.58]] }, { yan: 1, a: 304.3, b: 298.4, y: 2.95, h: 1.0, zemin: '#c4242b', yaz: [['SPOR GİYİM', '#ffffff', 0.52]] }, { yan: 1, a: 298.1, b: 291.8, y: 2.95, h: 0.95, zemin: '#1f6f63', yaz: [['ZÜCCACİYE', '#f2f1ea', 0.5]] },
  { yan: 1, a: 310.0, b: 304.8, y: 4.15, h: 0.9, zemin: '#e8eef4', yaz: [['SİGORTA', '#1f4f94', 0.5]] }, { yan: 1, a: 298.0, b: 293.4, y: 4.15, h: 0.9, zemin: '#6a2c66', yaz: [['KUAFÖR', '#ffffff', 0.52]] },
  { yan: 1, a: 325.4, b: 317.0, y: 2.95, h: 1.1, zemin: '#f0e6cb', serit: [[0, 1, 0.84, 1, '#b3231f'], [0.02, 0.46, 0.08, 0.76, '#b3231f']], yaz: [['SEVİNÇ', '#ffffff', 0.5]], yer: [0.05, 0.43], ek: [['PASTANESİ', '#2f7d3c', 0.5, 0.74, 0.42, 0.46]] },
  { yan: 1, dik: [325.9, 5.4, 6.5], y: 3.1, h: 0.95, zemin: '#17181a', yaz: [['ERCAN', '#f2c61c', 0.4], ['TAKSİ', '#f2c61c', 0.4]] },
  { yan: 1, a: 342.4, b: 326.6, y: 2.85, h: 2.9, zemin: '#ead9b6', logo: [0.5, 0.27, 0.24, '#c01f2c', '#c01f2c'], yaz: [['', '#fff', 0.56], ['HALKTAN', '#a3262a', 0.3]], ek: [['HALKTAN', '#ffffff', 0.095, 0.5, 0.27, 0.075]], isik: 0.7 },
  ...[7.1, 10.1, 13.1, 16.1].map((y, i) => ({ yan: 1, a: 331.4, b: 327.2, y, h: 0.95, zemin: ['#1b1c1f', '#24353a', '#3a2c1e', '#1b1c1f'][i], yaz: [['AVUKAT', ['#e9e6dc', '#e9e6dc', '#e2c77a', '#e9e6dc'][i], 0.5]], isik: i % 2 ? 0 : 0.5 })), { yan: 1, a: 341.6, b: 337.6, y: 10.1, h: 0.9, zemin: '#5aa9b0', yaz: [['MUHASEBE', '#ffffff', 0.46]], isik: 0 },
  { yan: 1, a: 358.6, b: 347.0, y: 3.0, h: 1.15, zemin: '#f3eee6', yaz: [['BEYAZIT RESTAURANT', '#b3262b', 0.56]] },
  { yan: 1, a: 369.8, b: 360.2, y: 2.95, h: 0.95, zemin: '#2b3134', yaz: [['LOKANTA · KAHVALTI', '#e7bd55', 0.46]] },
  // --- batısı, güney sıra ---
  { yan: -1, a: 242.8, b: 251.8, y: 2.6, h: 0.85, zemin: '#1f4b9c', logo: [0.07, 0.5, 0.4, '#f2c61c', '#1f4b9c'], yaz: [['CEP TELEFONU', '#ffffff', 0.5]] },
  { yan: -1, dik: [252.4, 5.4, 6.4], y: 3.0, h: 1.0, zemin: '#1b3f86', yuvarlak: true, logo: [0.5, 0.5, 0.3, '#f2c61c', '#1b3f86'], yaz: [['', '#fff', 0.1]] },
  { yan: -1, dik: [253.4, 5.55, 6.3], y: 3.9, h: 6.2, harf: true, zemin: '#e9ebe8', yaz: [['MAĞAZA', '#4a4e50', 0.72]], isik: 0.5 },
  { yan: -1, a: 253.0, b: 257.7, y: 2.95, h: 0.95, zemin: '#d7dad7', yaz: [['BAYAN GİYİM', '#7d2f63', 0.5]] },
  { yan: -1, dik: [261.5, 5.45, 6.35], y: 3.9, h: 6.4, harf: true, zemin: '#1c4a3b', yaz: [['VATAN ECZANESİ', '#e6f1ea', 0.94]], isik: 1.1 },
  { yan: -1, a: 261.2, b: 267.2, y: 2.95, h: 0.95, zemin: '#f2f5f2', yaz: [['VATAN ECZANESİ', '#c2202a', 0.5]] },
  { yan: -1, a: 271.5, b: 277.7, y: 2.95, h: 1.0, zemin: '#20242b', yaz: [['HALI · PERDE', '#f3e3c2', 0.52]] },
  { yan: -1, a: 281.0, b: 286.0, y: 2.95, h: 0.95, zemin: '#e2a017', yaz: [['TAVUK DÖNER', '#7a1410', 0.5]] }, { yan: -1, a: 286.3, b: 291.2, y: 2.95, h: 0.95, zemin: '#0f6f86', yaz: [['OPTİK', '#ffffff', 0.55]] },
  { yan: -1, a: 305.0, b: 315.0, y: 3.0, h: 1.0, zemin: '#34393d', yaz: [['ÇARŞI PASAJI', '#e6e2d6', 0.52]] },
  { yan: -1, dik: [317.2, 5.6, 7.5], y: 3.3, h: 1.45, zemin: '#eef0ee', serit: [[0.03, 0.19, 0.1, 0.42, '#c5283a']], yer: [0.22, 0.98], yaz: [['MERCANDENT', '#2b2f33', 0.3], ['Ağız ve Diş Sağlığı', '#2b2f33', 0.17], ['Polikliniği', '#2b2f33', 0.17]] },
  { yan: -1, a: 317.0, b: 323.4, y: 3.0, h: 1.0, zemin: '#2f8aa8', yaz: [['OPTİK · GÖZLÜK', '#ffffff', 0.46]] }, { yan: -1, a: 323.8, b: 330.0, y: 3.0, h: 1.0, zemin: '#f3c51d', yaz: [['EMLAK · SİGORTA', '#1c1c1e', 0.46]] }, { yan: -1, a: 330.4, b: 336.4, y: 3.0, h: 1.0, zemin: '#18191c', yaz: [['GİYİM', '#f1efe9', 0.55]] },
  { yan: -1, a: 317.4, b: 321.6, y: 7.2, h: 1.0, zemin: '#e6eceb', yaz: [['AVUKAT', '#23272a', 0.52]] }, { yan: -1, a: 318.0, b: 322.4, y: 10.2, h: 1.0, zemin: '#1d2022', yaz: [['AVUKAT', '#e9e6dc', 0.52]], isik: 0 },
  { yan: -1, a: 351.4, b: 364.0, y: 3.0, h: 1.2, zemin: '#e07a1c', yaz: [['BANKA', '#ffffff', 0.6]] }, { yan: -1, dik: [351.0, 6.4, 7.4], y: 3.6, h: 1.3, zemin: '#e88a20', yaz: [['BANKA', '#ffffff', 0.26]] },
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
const AGACLAR = [[1, 171.4], [1, 114.6], [1, 352.5], [1, 359.5], [1, 366]]; // Hacıoğlu'nun ve Harbi Ciğer'in önündekiler, taksi durağına doğru üç ağaç
// Direkler [yan, s, eksenden (yoksa 5,5)]: videolardan ±2 m; güneyde 100'ün doğusundakiler aralıktan tahmin. Tabanı açık çizginin hemen dışında.
const LAMBALAR = [[-1, 6.5], [1, 23.5], [-1, 36], [1, 45.4], [-1, 67], [1, 78], [-1, 96.6], [1, 111.2], [-1, 130], [1, 137.2], [-1, 163], [1, 174], [-1, 196.4], [1, 206], [-1, 224.6], [1, 240.6, 6.7], [-1, 257], [1, 276], [-1, 287], [1, 307], [-1, 318], [1, 338], [-1, 348]];
const BABALAR = [6.2, 97.6, 113.1, 229.2, 244.5, -6.2]; // her sırada dört baba: 102 ve 235 kavşaklarının iki yanı, caddenin iki ucu (- sondan)
// Tek ağda toplanan eşya: [tür, yan, s, eksenden (yoksa bordür taşının üstü), dönüş]; masa ve sıfır uzaklık: cephenin önü
const ESYA = [...[24.6, 41.6, 86, 130.4, 172.6, 208].map((s) => [s < 100 ? 'cop' : 'siyahCop', 1, s]), ...[48.4, 74, 119.6, 158.4, 199, 226].map((s) => [s < 100 ? 'cop' : 'siyahCop', -1, s]), ...[[1, 262], [-1, 270.6], [1, 292], [-1, 299], [1, 329.4], [-1, 333]].map(([y, s]) => ['siyahCop', y, s]),
  ['dolap', 1, 55.0, 5.6], ['dolap', 1, 123.6, 5.6], ['dolap', -1, 131.0, 5.6], ['dolap', -1, 193.4, 5.6],
  ['masa', 1, 62.8], ['masa', 1, 65.6], ['masa', 1, 71.4], ['masa', 1, 74.2], ['masa', -1, 48.6], ['masa', 1, 189.0], ['masa', 1, 186.6], ['masa', -1, 183.0],
  ['ikili', -1, 319.2, 5.55], ['ikili', 1, 277.2, 5.55], ['etiketli', -1, 341.2, 5.6], ['kumbara', 1, 344.6, 6.1], ['beyaz', 1, 246.4, 6.0, Math.PI / 2], ['totem', 1, 161.6, 5.75], ['menu', 1, 170.0, 5.9], ['ayakli', 1, 178.2, 5.9, Math.PI / 2], ['ayakli', 1, 30.6, 5.9, Math.PI / 2], ['ayakli', -1, 262.6, 5.8, Math.PI / 2],
  ['tezgah', 1, 322.6, 5.0], ['tezgah', -1, 296.5, 5.2], ['bisiklet', 1, 165.0, 4.9, 0.12], ['bisiklet', 1, 28.6, 5.6], ['bisiklet', -1, 342.8, 5.5, 0.3], ['cay', -1, 184.6, 5.6], ['cay', 1, 349.8, 6.6],
  ['bank', 1, 355.8, 6.0], ['bank', 1, 362.8, 6.0], ['bank', -1, 345.0, 6.0], ['saksi', 1, 349.0, 5.7], ['saksi', -1, 361.6, 5.7], ['saksi', -1, 353.4, 5.7]]; // bank ve çiçeklik videolarda yok: taksi durağı ucuna kondu
export const ESYA_SAYI = ESYA.length + 1; // kulübeyle (araclar/carsi-dene.mjs hepsi yerinde mi diye bakar)

// ---------- donatı geometrileri ([geometri, renk] parçaları; sokak.js parcalariBirlestir ile birleşir) ----------
// Direk (v02): kalın koyu taban, tabandan çıkan eğri kol ile düz dikme, dikmenin tepesinde turuncu Ağrı Dağı ve saray kesmesi. +Z caddeye bakar.
const BAS = [2.44, 0]; // lamba başının carsiLambaBasi geometrisine göre kayması (yukarı, caddeye): ışık havuzu yerini o geometriden bilir
const KOL = [[1.98, -0.06], [3.3, -0.4], [4.8, -0.58], [6.4, -0.4], [7.9, 0.2], [8.95, 1.05], [9.55, 1.95]], DIKME = 0.1; // kolun ekseni [y, z]; düz dikmenin z'si
const SILUET = [[-0.5, 0], [0.5, 0], [0.5, 0.1], [0.42, 0.1], [0.41, 0.3], [0.385, 0.37], [0.36, 0.3], [0.355, 0.12], [0.3, 0.12], [0.29, 0.2], [0.24, 0.2], [0.235, 0.13], [0.17, 0.13], [0.16, 0.2], [0.1, 0.22], [0.06, 0.3], [0.02, 0.27], [-0.05, 0.46], [-0.1, 0.4], [-0.14, 0.47], [-0.2, 0.36], [-0.26, 0.3], [-0.32, 0.16], [-0.42, 0.08]].map((v) => new THREE.Vector2(...v));
let MOBIL = false; // carsiTabelaAgi yazar (sokak.js onu öbürlerinden önce çağırır)
const kolYolu = () => new THREE.CatmullRomCurve3(KOL.map(([y, z]) => new THREE.Vector3(0, y, z)));
export function carsiDirekParcalari() {
  const K = '#39444a', K2 = '#2a3236', n = MOBIL ? 9 : 18, m = MOBIL ? 5 : 8, yol = kolYolu(), kol = new THREE.TubeGeometry(yol, n, 1, m), p = kol.attributes.position, v = new THREE.Vector3(), sekiz = (r0, r1, h, y) => new THREE.CylinderGeometry(r1, r0, h, 8).rotateY(Math.PI / 8).translate(0, y, 0);
  for (let i = 0; i <= n; i++) { yol.getPointAt(i / n, v); const r = 0.085 - (0.048 * i) / n; for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; p.setXYZ(k, p.getX(k) * r, v.y + (p.getY(k) - v.y) * r, v.z + (p.getZ(k) - v.z) * r); } } // uca doğru incelir
  return [
    [new THREE.BoxGeometry(0.56, 0.04, 0.56).translate(0, 0.02, 0), K2], [sekiz(0.27, 0.25, 0.1, 0.09), K2], [sekiz(0.225, 0.225, 1.76, 1.02), K], [sekiz(0.245, 0.245, 0.05, 0.26), K2], [sekiz(0.245, 0.245, 0.05, 1.86), K2], [sekiz(0.25, 0.17, 0.09, 1.945), K2],
    [kol, K], [new THREE.CylinderGeometry(0.045, 0.056, 3.06, MOBIL ? 5 : 8).translate(0, 3.5, DIKME), K],
    [new THREE.ExtrudeGeometry(new THREE.Shape(SILUET), { depth: 0.04, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-0.02, 5.0, DIKME), '#dd8f20'],
  ];
}
const basYatir = (g) => g.rotateX(-0.42).translate(0, 7.22, 2.2); // baş, kolun ucundaki eğimle yukarı bakar
export const carsiLambaBasi = () => basYatir(new THREE.BoxGeometry(0.16, 0.035, 0.52));
// Direğin gece yanan süsleri (v06): kolda mavi beyaz kar tanesi, sarı saray kesmesi, kol ile dikmenin arasında altın petek kafes, soğuk beyaz lamba.
// Tek çizim; adında 'lamba' geçtiği için zaman.js akşam yakar. Renkler dört pikselli dokudan (parlayan renk zaman.js'in sıcak ışığına göre dengeli).
let susYer = []; // carsiYerlesim'in koyduğu direkler [x, y, z, yön]
function carsiSusAgi() {
  const yer = susYer; susYer = []; if (!yer.length) return null;
  const p = [], n = [], u = []; let x0 = 0;
  const kose = (k, y, z) => { p.push(x0, y, z); n.push(1, 0, 0); u.push((k + 0.5) / 4, 0.5); }, dort = (k, a, b, c, d) => { for (const [y, z] of [a, b, c, a, c, d]) kose(k, y, z); };
  const cizgi = (k, a, b, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, y = (-(b[1] - a[1]) / l) * w, z = ((b[0] - a[0]) / l) * w; dort(k, [a[0] - y, a[1] - z], [a[0] + y, a[1] + z], [b[0] + y, b[1] + z], [b[0] - y, b[1] - z]); };
  for (let i = 0; i < 6; i++) { // kar tanesi: altı yaprak, uzun kollar, uçlarında çatal
    const a = (i * Math.PI) / 3 + Math.PI / 6, q = (r, t) => [7.35 + Math.cos(a) * r - Math.sin(a) * t, 0.4 + Math.sin(a) * r + Math.cos(a) * t], Y = [q(0.05, 0), q(0.21, 0.085), q(0.4, 0), q(0.21, -0.085)];
    Y.forEach((b, k) => cizgi(0, b, Y[(k + 1) % 4], 0.012)); cizgi(0, q(0.4, 0), q(0.7, 0), 0.014); for (const [r, l] of [[0.44, 0.15], [0.56, 0.13]]) for (const s of [1, -1]) cizgi(0, q(r, 0), q(r + l * 0.72, s * l * 0.7), 0.012);
  }
  { // petek kafes: kolun ve dikmenin arasını doldurur
    const yol = kolYolu().getPoints(40), kolZ = (y) => { let i = 1; while (i < 40 && yol[i].y < y) i++; const A = yol[i - 1], B = yol[i]; return A.z + ((B.z - A.z) * (y - A.y)) / (B.y - A.y || 1); }, a = MOBIL ? 0.17 : 0.112, w = a * Math.sqrt(3), ic = ([y, z]) => y > 2.72 && y < 4.9 && z > kolZ(y) + 0.05 && z < DIKME - 0.03;
    for (let j = 0; j < 40; j++) for (let i = -6; i < 5; i++) { const y = 2.6 + j * a * 1.5, z = (i + (j % 2) / 2) * w, T = [[a, 0], [a / 2, w / 2], [-a / 2, w / 2], [-a, 0]].map(([dy, dz]) => [y + dy, z + dz]); for (let k = 0; k < 3; k++) if (ic(T[k]) && ic(T[k + 1])) cizgi(2, T[k], T[k + 1], 0.0085); }
    for (const [d0, d1] of [[2.72, 2.72], [4.9, 4.9]]) cizgi(2, [d0, kolZ(d0) + 0.04], [d1, DIKME - 0.03], 0.012);
  }
  const UC = THREE.ShapeUtils.triangulateShape(SILUET, []); for (x0 of [0.03, -0.03]) for (const f of UC) for (const i of f) kose(1, 5.0 + SILUET[i].y, DIKME - SILUET[i].x);
  { const g = basYatir(new THREE.BoxGeometry(0.17, 0.045, 0.54)).translate(0, ...BAS).toNonIndexed(); p.push(...g.attributes.position.array); n.push(...g.attributes.normal.array); for (let i = 0; i < g.attributes.position.count; i++) u.push(3.5 / 4, 0.5); }
  const doku = (R) => { const t = new THREE.DataTexture(new Uint8Array(R.flatMap(([a, b, c]) => { const h = new THREE.Color(a, b, c).getHex(); return [h >> 16, (h >> 8) & 255, h & 255, 255]; })), 4, 1); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const m = new THREE.MeshStandardMaterial({ roughness: 0.55, side: THREE.DoubleSide, map: doku([[0.26, 0.3, 0.33], [0.7, 0.27, 0.014], [0.17, 0.115, 0.04], [0.8, 0.82, 0.82]]), emissive: '#ffd9a0', emissiveIntensity: 0, emissiveMap: doku([[0.32, 0.55, 1], [0.6, 0.6, 0.12], [0.23, 0.21, 0.07], [0.52, 0.8, 1]]) });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
  const ag = new THREE.InstancedMesh(g, m, yer.length), o = new THREE.Object3D(); ag.name = 'carsi_sus_lamba'; m.userData.outlineParameters = { visible: false };
  yer.forEach(([x, y, z, yon], i) => { o.position.set(x, y, z); o.rotation.y = yon; o.updateMatrix(); ag.setMatrixAt(i, o.matrix); }); return ag;
}

// Paslanmaz baba (0,8 m)
export function carsiBabaParcalari() {
  return [
    [new THREE.CylinderGeometry(0.17, 0.18, 0.03, 12).translate(0, 0.015, 0), '#6d6f70'],
    [new THREE.CylinderGeometry(0.095, 0.095, 0.74, 12).translate(0, 0.39, 0), '#8f9496'],
    [new THREE.CylinderGeometry(0.099, 0.099, 0.045, 12).translate(0, 0.62, 0), '#3e4244'],
    [new THREE.CylinderGeometry(0.06, 0.097, 0.035, 12).translate(0, 0.777, 0), '#b4b8b9'],
  ];
}

// Taksi kulübesi, çöp kutusu, masa, dolap, bank …: dünya konumuyla tek listede (tek ağ, tek çizim)
export function carsiEsyaParcalari(yerler) {
  const P = [], G = {};
  for (const [tur, x, y, z, yon] of yerler) {
    const ek = (g, renk) => P.push([g.rotateY(yon).translate(x, y, z), renk]);
    if (CARSI_ESYA[tur]) ek((G[tur] ??= esyaGeo(CARSI_ESYA[tur], MOBIL)).clone(), null); // köşe rengi ve normali hazır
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
export const carsiKatilar = ({ baba = [], aski = [], manken = [], esya = [] }) => ({
  daire: [...baba.map(([x, , z]) => [x, z, 0.22]), ...manken.map(([x, , z]) => [x, z, 0.24])],
  kutu: [...aski.map(([x, , z, yon]) => [x, z, yon, 0.7, 0.28]), ...esya.filter(([tur]) => CARSI_KATI[tur]).map(([tur, x, , z, yon]) => [x, z, yon, ...CARSI_KATI[tur]])],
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
  const L = K[K.length - 1].s, kenar = genislik / 2 - CADDE.yaya, cik = { direk: [], bas: [], baba: [], aski: [], manken: [], agac: [], esya: [], tabela: [], eksik: [] };
  const yer = (s, off) => { const P = noktaAl(K, s), x = P.x + P.nx * off, z = P.z + P.nz * off; return [P, x, kot(x, z) + (Math.abs(off) > OLCU.oluk ? (K.yuk?.(s) ?? 0) * OLCU.yuk : 0), z]; }; // kaldırımın üstündeki eşya kaldırım kadar yüksekte
  const koy = (liste, s, off, aci, ...on) => { const [P, x, y, z] = yer(s, off); if (!uygun(x, z) || binaIcinde(x, z)) return false; liste.push([...on, x, y, z, aci(P)]); return true; };
  const caddeye = (yan) => (P) => Math.atan2(-P.nx * yan, -P.nz * yan);
  for (const [yan, s, o = kenar + 1.3] of LAMBALAR) koy(cik.direk, s, yan * o, caddeye(yan));
  cik.bas = cik.direk.map(([x, y, z, yon]) => [x + Math.sin(yon) * BAS[1], y + BAS[0], z + Math.cos(yon) * BAS[1], yon]); susYer = susYer.concat(cik.direk);
  for (const s of BABALAR) for (const o of [-2.7, -0.9, 0.9, 2.7]) koy(cik.baba, s < 0 ? L + s : s, o, () => 0);
  for (const [liste, yerler] of [[cik.aski, ASKILAR], [cik.manken, MANKENLER]]) for (const [yan, s, o] of yerler) {
    const d = cepheUzak(noktaAl(K, s), yan, binaIcinde);
    if (d !== null) koy(liste, s, yan * (d - o), caddeye(yan));
  }
  for (const [yan, s] of AGACLAR) koy(cik.agac, s, yan * (kenar + 1.35), () => s);
  for (const [tur, yan, s, o, don = 0] of ESYA) {
    const d = tur === 'masa' ? cepheUzak(noktaAl(K, s), yan, binaIcinde) : o ?? kenar + 0.58;
    if (d !== null) koy(cik.esya, s, yan * (tur === 'masa' ? d - 1.25 : d), (P) => caddeye(yan)(P) + don, tur);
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
          const duvar = (Q) => { for (let d = T.yasla === 2 ? -0.5 : -2; d < 2.5; d += 0.05) if (binaIcinde(Q[0] - nx * d, Q[1] - nz * d)) return [Q[0] - nx * (d - 0.05), Q[1] - nz * (d - 0.05)]; return null; };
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

// ---------- tabelalar: tek atlas, tek ağ; gece ışığı yarım boy ikinci atlasta ----------
// Ağın adında 'lamba' geçer: zaman.js akşam #ffd9a0 x 2,5 ile yakar. Işık atlasının renkleri buna bölünür, levha kendi renginde yanar.
const YAKAN = [2.5, 1.735, 0.88], _r = new THREE.Color(), isikRenk = (renk, k) => { _r.set(renk); const v = [_r.r, _r.g, _r.b].map((a, i) => Math.min(1, (a * k) / YAKAN[i])); return '#' + _r.setRGB(...v).getHexString(); }, parlaklik = (renk) => { _r.set(renk); return 0.21 * _r.r + 0.72 * _r.g + 0.07 * _r.b; };
const rast = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
// levhayı [x, y, w, h] kutusuna çizer; gece: ışık atlası için (null ya da { zemin, harf } güçleri)
function levhaBoya(c, T, x, y, w, h, gece = null) {
  const Z = gece ? (r) => isikRenk(r, gece.zemin) : (r) => r, H = gece ? (r, k = 1) => isikRenk(r, gece.harf * k) : (r) => r, yaz = (metin, renk, px, en, mx, my) => { c.font = `bold ${px}px Arial, sans-serif`; const g = c.measureText(metin).width; if (g > en) { px *= en / g; c.font = `bold ${px}px Arial, sans-serif`; } c.fillStyle = H(renk); if (gece?.hale) { c.shadowColor = c.fillStyle; c.shadowBlur = px * 0.12; } c.fillText(metin, mx, my); c.shadowBlur = 0; };
  if (T.zemin2) { const g = c.createLinearGradient(x, y, x + w, y + h * 0.4); g.addColorStop(0.1, Z(T.zemin)); g.addColorStop(1, Z(T.zemin2)); c.fillStyle = g; } else c.fillStyle = Z(T.zemin);
  c.fillRect(x, y, w, h);
  if (T.tugla && !gece) { // [kat, göz]: tuğla sıraları ton ton, sonra kolonlar ve kat kirişleri
    const [kat, goz] = T.tugla, b = Math.max(1.5, h / 87), e = b * 2.2; for (let j = 0; j * b < h; j++) for (let i = -1; i * e < w; i++) { const r = rast(i, j + 3); c.fillStyle = r < 0.2 ? '#bd7a55' : r < 0.4 ? '#dc9c74' : r < 0.5 ? '#ad6c4b' : '#cf8a60'; c.fillRect(x + (i + (j % 2) / 2) * e, y + j * b, e * 0.93, b * 0.86); }
    for (let i = 0; i <= goz; i++) { c.fillStyle = '#c9b9a6'; c.fillRect(x + (w - w * 0.045) * (i / goz), y, w * 0.045, h); } for (let j = 0; j <= kat; j++) { c.fillStyle = '#c4b19c'; c.fillRect(x, y + (h - h * 0.022) * (j / kat), w, h * 0.022); }
  }
  if (T.damla) { c.fillStyle = Z(T.damla); for (let i = 0, q = x; q < x + w; i++) { const e = h * (0.03 + 0.05 * rast(i, 3)), b = h * (0.06 + 0.42 * rast(i, 5) ** 2); c.fillRect(q, y, e, b); c.beginPath(); c.arc(q + e / 2, y + b, e / 2, 0, 7); c.fill(); q += e * (1 + rast(i, 7) * 0.8); } }
  if (T.kutu) { c.fillStyle = Z(T.kutu); c.fillRect(x + w * 0.24, y + h * 0.06, w * 0.52, h * 0.88); }
  if (T.dama) { const q = h / 6; c.fillStyle = Z('#1b1c18'); for (let j = 0; j < 6; j++) for (let i = j % 2; i * q < w; i += 2) if (j < 1 || j > 4) c.fillRect(x + i * q, y + j * q, q, q); }
  for (const [a, b, d, e, renk] of T.serit ?? []) { c.fillStyle = H(renk, 0.9); c.fillRect(x + w * a, y + h * d, w * (b - a), h * (e - d)); }
  if (T.logo) { const [a, b, r, renk, ic] = T.logo; for (const [k, q] of [[1, renk], [0.84, ic], [0.76, renk], [0.4, ic]]) { c.fillStyle = H(q, 0.8); c.beginPath(); c.arc(x + w * a, y + h * b, h * r * k, 0, 7); c.fill(); } }
  if (T.harf) { // harfler alt alta; boşluk yarım harf yer tutar
    const [yazi, renk, oran] = T.yaz[0], pay = [...yazi].map((q) => (q === ' ' ? 0.5 : 1)), adim = (h * 0.96) / pay.reduce((a, q) => a + q, 0), px = Math.min(adim * oran, w * 0.92);
    let q = y + h * 0.02; [...yazi].forEach((harf, j) => { if (harf !== ' ') yaz(harf, renk, px, w, x + w / 2, q + adim * pay[j] * 0.54); q += adim * pay[j]; });
  } else {
    let yy = y + h * (0.5 - T.yaz.reduce((a, q) => a + q[2] * 1.18, 0) / 2); const [y0, y1] = T.yer ?? (T.kutu ? [0.26, 0.74] : T.logo && T.logo[0] < 0.3 ? [T.logo[0] * 2, 0.97] : [0.05, 0.95]);
    for (const [yazi, renk, oran] of T.yaz) { if (yazi) yaz(yazi, renk, h * oran, w * (y1 - y0), x + (w * (y0 + y1)) / 2, yy + h * oran * 0.59); yy += h * oran * 1.18; }
  }
  for (const [yazi, renk, oran, a, b, en] of T.ek ?? []) yaz(yazi, renk, h * oran, w * en, x + w * a, y + h * b);
  if (!gece) { c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = Math.max(1, h * 0.03); c.strokeRect(x, y, w, h); }
}
const DIREK_YAZI = { h: 0.16, zemin: '#39444a', yaz: [['DOĞUBAYAZIT BELEDİYESİ', '#d5dadb', 0.72]] }; // direk tabanının iki yanında aşağıdan yukarı (v02, v06)
export function carsiTabelaAgi(liste, malzemeYap, { mobil = false } = {}) {
  MOBIL = mobil;
  if (!liste.length || typeof document === 'undefined') return null;
  const W = mobil ? 1024 : 2048, H = W, tuval = (n) => { const t = document.createElement('canvas'); t.width = t.height = n; const c = t.getContext('2d'); c.textAlign = 'center'; c.textBaseline = 'middle'; return [t, c]; }, direk = [...susYer];
  const boy = liste.map(({ T, A, B, serbest }) => [serbest ? Math.hypot(B[0] - A[0], B[1] - A[1]) : Math.abs(T.a - T.b), T.h].map((v) => v * (T.olcek ?? 1))); boy.push([2.6, 0.28]); const sira = boy.map((_, i) => i).sort((a, b) => boy[b][1] - boy[a][1]);
  let yer, ppm = mobil ? 64 : 128;
  // raflara dizer; sığmazsa çözünürlüğü düşürür (ilk 8 piksel düz beyaz: tabela kasasının yanları)
  for (; ppm > 12; ppm *= 0.96) {
    yer = []; let x = 8, y = 0, raf = 0, sigar = true;
    for (const i of sira) {
      const w = Math.min(W - 16, Math.ceil(boy[i][0] * ppm)), h = Math.ceil(boy[i][1] * ppm);
      if (x + w + 4 > W) { x = 8; y += raf + 4; raf = 0; }
      if (y + h > H) { sigar = false; break; }
      yer[i] = [x, y, w, h]; x += w + 4; raf = Math.max(raf, h);
    }
    if (sigar) break;
  }
  const [t, c] = tuval(W), [t2, c2] = tuval(W / 2); c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H); c2.fillStyle = '#000000'; c2.fillRect(0, 0, W, H); c2.scale(0.5, 0.5);
  const boya = (T, [x, y, w, h], i) => { // açık zemin: ışıklı kutu; koyu zemin: yalnız harfler yanar; tente ve büyük afiş loş; bir kısmı sönük
    const acik = parlaklik(T.zemin) > 0.4 || !!T.zemin2, G = T.isik ?? (T.cik ? 0.14 : T.h > 1.9 ? 0.35 : rast(i, 11) < 0.14 ? 0.05 : 1), gece = { zemin: G * (acik ? 0.6 : 0.09), harf: G * (acik && !T.logo ? 0.6 : 1.2), hale: !acik && G > 0.5 };
    for (const [k, g] of [[c, null], [c2, gece]]) { k.save(); k.beginPath(); k.rect(x, y, w, h); k.clip(); levhaBoya(k, T, x, y, w, h, g); k.restore(); }
  };
  const P = [], N = [], C = [], U = [], I = [], beyaz = new THREE.Color(1, 1, 1);
  const yuz = (k, nn, uv, renk) => { const b = P.length / 3; k.forEach((v, j) => { P.push(...v); N.push(...nn); C.push(renk.r, renk.g, renk.b); U.push(...uv[j]); }); for (let j = 2; j < k.length; j++) I.push(b, b + j - 1, b + j); };
  const uvKutu = ([x, y, w, h]) => [(x + 1) / W, (x + w - 1) / W, 1 - (y + h - 1) / H, 1 - (y + 1) / H], duz = Array(4).fill([3 / W, 0.5]);
  liste.forEach(({ T, A, B, kot, nx, nz, serbest }, i) => {
    boya(T, yer[i], i);
    // kasa: ön yüz dokulu, yan, üst ve alt yüzler zemin renginde
    const o1 = T.tugla ? 0.05 : T.yasla ? 0.28 : serbest ? 0.05 : T.cik ?? (T.h > 1.9 ? 0.45 : 0.28), // pano pencere pervazının önünde durur
      o0 = 0.02, y0 = kot + T.y, y1 = y0 + T.h, r = new THREE.Color(T.zemin).multiplyScalar(0.7), n = (Q, o, yk) => [Q[0] + nx * o, yk, Q[1] + nz * o], [u0, u1, v0, v1] = uvKutu(yer[i]), dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz) || 1;
    if (T.yuvarlak) { const Q = Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * 6.2832; return [0.5 + 0.5 * Math.cos(a), 0.5 + 0.5 * Math.sin(a)]; }); yuz(Q.map(([a, b]) => [A[0] + dx * a + nx * o1, y0 + T.h * b, A[1] + dz * a + nz * o1]), [nx, 0, nz], Q.map(([a, b]) => [u0 + (u1 - u0) * a, v0 + (v1 - v0) * b]), beyaz); return; }
    // tentede (cik) ön yüz eğik: üst kenar duvarda, alt kenar dışarıda
    const ust = T.cik ? 0.1 : o1;
    yuz([n(A, o1, y0), n(B, o1, y0), n(B, ust, y1), n(A, ust, y1)], T.cik ? [nx * 0.5, 0.86, nz * 0.5] : [nx, 0, nz], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], beyaz);
    yuz([n(A, o0, y0), n(A, o1, y0), n(A, ust, y1), n(A, o0, y1)], [-dx / l, 0, -dz / l], duz, r); yuz([n(B, o1, y0), n(B, o0, y0), n(B, o0, y1), n(B, ust, y1)], [dx / l, 0, dz / l], duz, r);
    if (!T.cik) yuz([n(A, o1, y1), n(B, o1, y1), n(B, o0, y1), n(A, o0, y1)], [0, 1, 0], duz, r); else yuz([n(A, o1, y0 - 0.16), n(B, o1, y0 - 0.16), n(B, o1, y0), n(A, o1, y0)], [nx, 0, nz], duz, r); // tentenin sarkan eteği
    if (T.arka) yuz([n(B, o0, y0), n(A, o0, y0), n(A, o0, y1), n(B, o0, y1)], [-nx, 0, -nz], duz, r);
    yuz([n(A, o0, y0), n(B, o0, y0), n(B, o1, y0), n(A, o1, y0)], [0, -1, 0], duz, r);
  });
  { const q = yer[liste.length], [u0, u1, v0, v1] = uvKutu(q); for (const [k, g] of [[c, null], [c2, { zemin: 0.06, harf: 1.3, hale: true }]]) { k.save(); k.beginPath(); k.rect(...q); k.clip(); levhaBoya(k, DIREK_YAZI, ...q, g); k.restore(); }
    for (const [x, y, z, yon] of direk) for (const s of [1, -1]) { const S = Math.sin(yon), K = Math.cos(yon), d = (lz, yk) => [x + s * 0.2095 * K + lz * S, y + yk, z - s * 0.2095 * S + lz * K], b = 0.08 * s; yuz([d(-b, 0.32), d(-b, 1.8), d(b, 1.8), d(b, 0.32)], [s * K, 0, -s * S], [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], beyaz); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeBoundingSphere();
  const doku = (q) => { const m = new THREE.CanvasTexture(q); m.colorSpace = THREE.SRGBColorSpace; m.anisotropy = mobil ? 4 : 8; return m; };
  const mat = new THREE.MeshStandardMaterial({ map: doku(t), vertexColors: true, roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 0, emissiveMap: doku(t2) }); mat.userData.outlineParameters = { visible: false }; // tutak-levha.js levhalarıyla aynı kuruluş: yeni gölgelendirici derlenmez
  const m = new THREE.Mesh(g, mat); m.name = 'carsi_tabela_lamba'; m.castShadow = !mobil; m.receiveShadow = true;
  const sus = carsiSusAgi(); if (sus) m.add(sus);
  return m;
}
