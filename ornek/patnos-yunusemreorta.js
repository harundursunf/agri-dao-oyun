// Yunus Emre Ortaokulu (Patnos, Yunus Emre Cad.): tip okul, alt iki kat antrasit, üst iki kat beyaz; batı avluda alınlıklı mavi tabelalı giriş.
// Kaynak: iletisim/kurumlar/foto-patnos/yunusemreorta.jpg; yer uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m). Ortak çizim: patnos-tip-okul.js.
// TAHMİN: patnos-tip-okul.js başındaki liste; avlu sınırı ve güneybatıdaki kapının yeri.
import { cerceve } from './tutak-ortak.js';
import { tipOkul } from './patnos-tip-okul.js';

const G = cerceve([1553, -933], 45); // güneybatıdaki araba kapısı, +v sokağa
const KAMPUS = [[1555.4, -930.6], [1550.6, -935.4], [1549, -938], [1558, -950], [1558, -1003], [1582, -1004], [1593.5, -997], [1601, -980], [1609, -962], [1618, -943], [1613, -941], [1601, -933], [1592, -929], [1583, -940], [1570, -936], [1561, -929]];
const T = tipOkul({
  kod: 'yunusemreorta', O: [1593.5, -957], ACI: 62, kapi: [1553, -933], kapiAci: 45, sil: ['g-kuzeydogu-13-74'],
  yol: [[1541, -922]], yolTur: 'toprak', rampaYol: '#84796a', kampus: KAMPUS, avlu: KAMPUS, tel: KAMPUS.slice(2).reverse(),
  agac: [[1578.5, -955.3, 2, 9], [1571.9, -963.2, 2, 9.5]],
  alt: '#635f5c', ust: '#eeeade', bant: '#c2b68f', sacak: '#e2ded5', soveAlt: '#e8eae9', soveUst: '#57585c', kose: ['#d5d0c6', '#57585c'], tas: '#b0a695',
  direk: '#e8eae9', alinlik: '#e8eae9', bayrak: [-19, 15.6], yazi: [['AĞRI - PATNOS', 42, 30], ['YUNUS EMRE', 96, 54], ['ORTAOKULU', 148, 50]],
});
export const YUNUSEMREORTA_YER = T.YER, yunusemreortaVeri = T.veri, yunusemreortaBos = T.bos, yunusemreortaKur = T.kur, YUNUSEMREORTA_OLCU = T.OLCU;
