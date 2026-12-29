// Ağrı Caddesi göbeği ve çevresi (ilçe yapıları gibi yüklenir: ilce.js, grup adı agri_gobek). Yerleşim gobek-veri.js, ada ve donatı gobek-ada.js, kaldırım gobek-doseme.js, yapılar gobek-yapi.js.
import { bolumKur } from './tutak-ortak.js';
import { levhaKur } from './tutak-levha.js';
import { gobekVeri, gobekBos } from './gobek-veri.js';
import { dosemeAgi } from './gobek-doseme.js';
import { adaCiz, LEV } from './gobek-ada.js';
import { yapiKur } from './gobek-yapi.js';

const O = [-4118, -3112], sigdir = (L) => [...L].sort((a, b) => b.px[1] - a.px[1]); // tuvale boy sırasıyla dizilir
export function gobekKur(zemin, { mobil = false } = {}) {
  const D = dosemeAgi(zemin, { mobil }); let R = bolumKur('agri_gobek', [['ada', O, (B) => { B.yuru.push(...D.yuru); adaCiz(B, zemin); }]], zemin, mobil);
  R.grup.add(D.ag); D.ag.updateMatrixWorld(true); R.sayi.cizim++; R.sayi.ucgen += D.ucgen; return levhaKur(R, 'agri_gobek', O, zemin, sigdir(LEV.liste), { mobil, boy: 528 });
}
export const AGRI_GOBEK = [
  { yer: [{ x: -4120, z: -3112, r: 85 }], veri: gobekVeri, bos: gobekBos, kur: gobekKur },
  { yer: [{ x: -4120, z: -3095, r: 110 }], bos: gobekBos, kur: yapiKur },
];
