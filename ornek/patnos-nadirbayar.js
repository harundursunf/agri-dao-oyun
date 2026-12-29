// Nadir Bayar Ortaokulu (Patnos, Sütlüpınar Mah.): tip okulun aynalısı, alt iki kat mor-gri, üst iki kat krem; doğu avluda mavi alınlıklı giriş.
// Kaynak: iletisim/kurumlar/foto-patnos/nadirbayar.jpg; yer uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m). Ortak çizim: patnos-tip-okul.js.
// TAHMİN: patnos-tip-okul.js başındaki liste; girişin sağdaki yeri (avlu uydusundan), rampa duvarı, bayrak, avlu sınırı, kuzeydeki kapının yeri.
import { tipOkul } from './patnos-tip-okul.js';

const KAMPUS = [[490.65, -1697.5], [448, -1695], [448, -1634.5], [501, -1634.5], [501, -1697], [497.35, -1697.5]];
const T = tipOkul({
  kod: 'nadirbayar', O: [468.5, -1660.5], ACI: -84, s: -1, kapi: [494, -1697.5], kapiAci: 180, sil: ['g-kuzey-5-219'],
  yol: [[494, -1703.3]], kampus: KAMPUS, avlu: KAMPUS, tel: KAMPUS.slice(1, -1), agac: [[452, -1690, 0, 9], [452, -1648, 0, 10]],
  alt: '#a89fa5', ust: '#e4ddbf', bant: '#eeebe2', sacak: '#ddd6bd', soveAlt: '#e2dabd', soveUst: '#6b605a', kose: ['#b9b0b4', '#eee8cf'], dis: { en: 0.14, dis: 0.14 }, tas: '#9d8e7e',
  direk: '#e6e0c8', alinlik: '#2a68ad', bayrak: [15.8, 14.8], yazi: [['AĞRI - PATNOS', 50, 30], ['NADİR BAYAR ORTAOKULU', 115, 52]],
});
export const NADIRBAYAR_YER = T.YER, nadirbayarVeri = T.veri, nadirbayarBos = T.bos, nadirbayarKur = T.kur, NADIRBAYAR_OLCU = T.OLCU;
