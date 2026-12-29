// Süphan Anaokulu (Patnos): tip anaokulu; hardal sarısı duvar, beyaz pencere çerçeveleri, giriş batı avluya.
// Kaynak: iletisim/kurumlar/foto-patnos/suphanana.jpg; yer uydudan (Esri, Bing). Ortak çizim: patnos-tip-ana.js. Avludaki büst çizilmez.
// TAHMİN: yapının bu olduğu (Bakanlık noktası bozuk); patnos-tip-ana.js başındaki liste; avlu sınırı, batıdaki kapının yeri.
import { tipAna } from './patnos-tip-ana.js';

const KAMPUS = [[-1775.7, 2761.3], [-1773, 2784], [-1720, 2771], [-1721, 2731], [-1738, 2728.2], [-1778.8, 2735.6], [-1776.5, 2754.7]];
const T = tipAna({
  kod: 'suphanana', O: [-1736.6, 2754], ACI: 80, kapi: [-1776.1, 2758], kapiAci: 83, sil: ['g-guneybati-14-297'],
  yol: [[-1784.4, 2759], [-1779.1, 2758.4]], yolTur: 'toprak', rampaRenk: '#84796a', kampus: KAMPUS,
  avlu: [[-1775, 2737.5], [-1745, 2737.5], [-1745, 2771], [-1772.5, 2778]], tel: KAMPUS.slice(1, -1), agac: [[-1724.5, 2735, 0, 9], [-1725, 2766, 1, 5.5]],
  duvar: '#d3a43a', pano: '#e6e7e5', cerceveler: ['#f1f0ea'], ustCerceve: '#f1f0ea', sagUst: '#f1f0ea', sagAlt: '#f1f0ea',
  kutu: '#cfa03a', tabela: '#9d3458', yazi: ['SÜPHAN', 'ANAOKULU'],
});
export const SUPHANANA_YER = T.YER, suphananaVeri = T.veri, suphananaBos = T.bos, suphananaKur = T.kur, SUPHANANA_OLCU = T.OLCU;
