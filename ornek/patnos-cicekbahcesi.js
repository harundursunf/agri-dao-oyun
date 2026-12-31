// Çiçek Bahçesi Anaokulu (Patnos, Zorlu Cad. No 75): tip anaokulu; açık mavi duvar, turuncu kapı kutusu, sağda sarı şeritler.
// Kaynak: iletisim/kurumlar/foto-patnos/cicekbahcesi.jpg (yalnız giriş); yer uydudan (Esri, Bing) ve oyundaki bina kutusundan. Ortak çizim: patnos-tip-ana.js.
// TAHMİN: patnos-tip-ana.js başındaki liste; girişin kuzey yüzde oluşu, fotoğrafta görünmeyen sütunların rengi, avlu sınırı,
// caddedeki yaya kapısının yeri (cadde yapıya yakın, araba kapısı yok).
import { tipAna } from './patnos-tip-ana.js';

const KAMPUS = [[496.72, -973.23], [498, -977], [469.5, -986], [458.5, -955], [460, -949.5], [485.5, -940], [495.88, -970.77]];
const T = tipAna({
  kod: 'cicekbahcesi', O: [475.3, -956], ACI: 200.2, kapi: [496.3, -972], kapiAci: -71.3, sil: ['g-kuzey-8-229'],
  kampus: KAMPUS, avlu: KAMPUS, tel: KAMPUS.slice(1, -1), agac: [[470, -982, 1, 5]],
  duvar: '#a4bcd6', pano: '#bdd1e4', cerceveler: ['#2e5b7c'], ustCerceve: '#d8b93c', sagUst: '#d8b93c', sagAlt: '#d8b93c',
  kutu: '#d4742a', tabela: '#b0508c', yazi: ['ÇİÇEK BAHÇESİ', 'ANAOKULU'],
});
export const CICEKBAHCESI_YER = T.YER, cicekbahcesiVeri = T.veri, cicekbahcesiBos = T.bos, cicekbahcesiKur = T.kur, CICEKBAHCESI_OLCU = T.OLCU;
