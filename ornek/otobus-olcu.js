// Otobüsün ortak ölçüleri: dış gövde (arac-otobus.js) ile iç mekân (otobus-ic.js, otobus-kokpit.js) aynı sayılara oturur, arada boşluk kalmaz.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı; lastiklerin altı y = 0. Ölçüler metre. 13 m, 2+1 koltuk, 45 yolcu.
import { egri } from './arac-ortak.js';

export const OLCU = {
  EN: 1.275,                         // dış yarı en (en geniş yer, etek üstü)
  IC_EN: 1.20,                       // iç kaplamanın yarı eni (cam altı)
  AKS: [3.64, -3.18], R: 0.51,       // dingiller ve lastik yarıçapı
  ETEK: 0.29,                        // gövdenin alt kenarı
  TABAN: 1.565,                      // yolcu salonunun taban üstü
  SOFOR_TABAN: 0.765,                // sürücü bölmesinin taban üstü (z > 4.75)
  TAVAN: 3.35,                       // iç tavanın altı
  CAM_ALT: 2.015, CAM_UST: 3.44,     // yan camlar
  SOFOR_CAM_ALT: 1.33,               // sürücü yan camı (z 4.84…6.04)
  ON_CAM_ALT: 1.36, ON_CAM_UST: 3.40,
  ON_CAM_X: 1.205,                   // ön camın görünen yarı eni; buradan yan yüze (KOSE_Z) kadarı A direği
  KOSE_Z: 6.08,                      // ön köşe yuvarlağının yan yüze değdiği yer
  KAPI_ON: { z0: 5.10, z1: 6.06, alt: 0.29, ust: 3.43 },    // sağ yan (x < 0)
  KAPI_ORTA: { z0: -2.26, z1: -1.49, alt: 0.29, ust: 2.015 },
  TABELA: { y0: 2.977, y1: 3.277, x: 0.967, z: 6.13 },      // ön camın ardındaki hedef tabelası: yüzü dışın, z < 6.10'daki arkası için kaplama için
  ARKA_Z: -6.36, GOZ: [0.64, 1.91, 5.12],
  DIREK: [4.80, 3.25, 1.70, 0.15, -1.40, -2.95, -4.50, -6.05],   // yan camların ek yerleri (içteki direkler de burada)
  AYNA: { sol: [1.58, 2.18, 6.16], sag: [-1.46, 2.24, 6.70], w: 0.22, h: 0.38, kose: 0.3, disbukey: 1.5 },   // cam merkezleri; kabı ve kolu dış çizer
};
// Yan yüzün kesiti: her kotta dış yarı en. Etek içe döner, 1,18'de bagaj kapağı derzi, 1,76'da omuz çizgisi, camlar hafif içe yatık
export const yanYuz = egri([[0.29, 1.243], [0.325, 1.258], [0.40, 1.266], [0.60, 1.2725], [0.90, 1.275], [1.10, 1.2738], [1.165, 1.2725], [1.186, 1.2682], [1.205, 1.2662], [1.25, 1.2672], [1.45, 1.2715],
  [1.66, 1.2745], [1.735, 1.2745], [1.765, 1.2715], [1.805, 1.2665], [1.87, 1.2642], [2.015, 1.2625], [2.50, 1.258], [3.0, 1.252], [3.30, 1.247], [3.44, 1.243]]);
// Ön yüzün her kottaki derinliği [y, z] (x = 0): tampon, burun, ön cam 1.36…3.40, tepe
export const ON_KOT = [[0.29, 6.375], [0.325, 6.432], [0.40, 6.468], [0.56, 6.486], [0.70, 6.480], [0.80, 6.472], [0.95, 6.484], [1.10, 6.482], [1.25, 6.462], [1.31, 6.448],
  [1.36, 6.436], [1.68, 6.425], [2.48, 6.388], [2.97, 6.349], [3.25, 6.315], [3.40, 6.288], [3.50, 6.20], [3.58, 6.06], [3.65, 5.74]];
export const onKot = egri(ON_KOT);
// Ön yüzün (kaporta ve ön cam) noktası: x −EN…EN, y kot, d dışa ofset → [x, y, z]. Köşe yan yüze teğet biter: |x| = yanYuz(y) → z = KOSE_Z
export function onYuz(x, y, d = 0) {
  const X = yanYuz(y), t = Math.min(1, Math.abs(x) / X), bombe = onKot(y);
  return [Math.sign(x) * t * X, y, bombe - (bombe - OLCU.KOSE_Z) * (0.38 * t * t + 0.62 * (1 - Math.sqrt(1 - t ** 8))) + d];
}
// Sürücü yan camının alt kenarı: salon camı hizasından (2.015) öne doğru kıvrılıp 1.33'e iner
export const soforCamAlt = (z) => { const t = Math.min(1, Math.max(0, (z - 4.82) / 0.70)); return OLCU.CAM_ALT - (OLCU.CAM_ALT - OLCU.SOFOR_CAM_ALT) * t * t * (3 - 2 * t); };
