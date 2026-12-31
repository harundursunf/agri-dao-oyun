// Selahaddin Eyyubi Ortaokulu (Patnos, Yunus Emre Mah.): tip okul, krem (alt iki kat bir ton koyu), batı avluda alınlıklı giriş, küçük kale.
// Kaynak: iletisim/kurumlar/foto-patnos/selahaddin.jpg (tabelada "İLKOKULU" okunuyor, o yazıldı); yer uydudan (Esri 2025, Bing) ve oyundaki bina kutusundan (±3 m). Ortak çizim: patnos-tip-okul.js.
// TAHMİN: patnos-tip-okul.js başındaki liste; avlu sınırı, güneydeki kapının yeri, kalenin yeri.
import { cerceve } from './tutak-ortak.js';
import { tipOkul } from './patnos-tip-okul.js';

const W = cerceve([1121.4, -1999.6], 58);
const KAMPUS = [[1124.4, -1971], [1134.9, -1978.8], [1150.6, -1991.2], [1153, -1994], [1139, -2019], [1130, -2029], [1105, -2031], [1100, -2022], [1062, -2005], [1072, -1987], [1104, -1987], [1110.3, -1978.8], [1116, -1969], [1119.2, -1966.8]];
function kale(B) { // kırmızı borulu küçük kale: ağzı girişe bakar
  const q = (u, v, h) => { const p = W(u, v); return [p[0], B.Y(...p) + h, p[1]]; }, K = '#b8333a';
  for (const v of [20, 23]) { B.boru(q(-20, v, -0.1), q(-20, v, 2), 0.05, K, { m: 4 }); B.boru(q(-20, v, 2), q(-21.2, v, 0), 0.025, '#d8d8d4', { m: 4 }); const p = W(-20, v); B.engel.push([...p, p[0] + 0.01, p[1], 0.08]); }
  B.boru(q(-20, 20, 2), q(-20, 23, 2), 0.05, K, { m: 4 }); B.engel.push([...W(-21.2, 20), ...W(-21.2, 23), 0.1]);
}
const T = tipOkul({
  kod: 'selahaddin', O: [1121.4, -1999.6], ACI: 58, kapi: [1121.8, -1968.9], kapiAci: -38, sil: ['g-kuzeydogu-4-64'],
  yol: [[1124.5, -1965.4]], yolTur: 'toprak', rampaYol: '#84796a', kampus: KAMPUS, avlu: KAMPUS, tel: KAMPUS.slice(1, -1),
  agac: [[1070, -2000, 0, 8], [1147, -1998, 2, 6]], ek: kale,
  alt: '#dabd98', ust: '#ecd4b0', bant: '#eeebe3', sacak: '#ddd2bd', soveAlt: '#5d5750', soveUst: '#5d5750', kose: ['#eeebe3', '#eeebe3'], dis: { en: 0.14, dis: 0.14 }, tas: '#a89c8a',
  direk: '#e8d1ae', alinlik: '#e8d1ae', rampaRenk: '#cbbb9f', bayrak: [-15.8, 14.8], yazi: [['AĞRI - PATNOS', 38, 24], ['SELAHADDİN EYYUBİ', 90, 46], ['İLKOKULU', 142, 46]],
});
export const SELAHADDIN_YER = T.YER, selahaddinVeri = T.veri, selahaddinBos = T.bos, selahaddinKur = T.kur, SELAHADDIN_OLCU = T.OLCU;
