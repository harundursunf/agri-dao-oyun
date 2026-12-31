// Nene Hatun Anaokulu (Patnos, 1579. Sk. No 18): tip anaokulu; somon duvar, renkli pencere çerçeveleri, giriş doğu avluya.
// Kaynak: iletisim/kurumlar/foto-patnos/nenehatun.jpg; yer uydudan (Esri 2025) ve oyundaki bina kutusundan (±3 m). Ortak çizim: patnos-tip-ana.js.
// TAHMİN: patnos-tip-ana.js başındaki liste; girişin doğu yüzde oluşu (uzun yüz, avlu), avlu sınırı, kuzeydeki kapının yeri.
import { tipAna } from './patnos-tip-ana.js';

const KAMPUS = [[434.65, -1693.3], [408, -1685.5], [408, -1636.5], [447.8, -1636.5], [447.8, -1694.2], [441.35, -1693.7]];
const T = tipAna({
  kod: 'nenehatun', O: [426, -1651.8], ACI: -90, kapi: [438, -1693.5], kapiAci: 176.5, sil: ['g-kuzey-5-344'],
  yol: [[438, -1702.1]], kampus: KAMPUS, avlu: KAMPUS, tel: KAMPUS.slice(1, -1), agac: [[411.5, -1678, 0, 8], [411.5, -1660, 2, 5]],
  duvar: '#c77f76', pano: '#e6e0d0', cerceveler: ['#5b6a62', '#cf7244', '#48709c', '#4b4852'], ustCerceve: '#52704f', sagUst: '#48709c', sagAlt: '#cf7244',
  kutu: '#533a3a', tabela: '#d98f9c', yazi: ['NENE HATUN', 'ANAOKULU'],
});
export const NENEHATUN_YER = T.YER, nenehatunVeri = T.veri, nenehatunBos = T.bos, nenehatunKur = T.kur, NENEHATUN_OLCU = T.OLCU;
