// İlçenin köy verisi (veri/<ilçe>/koyler.json, 2–4 MB): köy dünyası (koyler.js) ve yol tarifi ağı (yol-agi.js) aynı dosyayı kullanır.
// Eskiden ikisi ayrı ayrı indirip ayrıştırıyordu. Burada bir kez alınır; yollar: dosyadaki ham yol listesi (koyler.js kendi listesine
// Tendürek yolunu ve elle çizilen köy sokaklarını ekler, yol tarifi ham listeyi kullanmayı sürdürür).
import { VERI } from './ilce.js';
let soz = null;
export const koyVerisi = () => (soz ??= fetch(new URL('./' + VERI + 'koyler.json', import.meta.url)).then((r) => r.json()).then((veri) => ({ veri, yollar: [...(veri.yollar ?? [])] })).catch((h) => { soz = null; throw h; }));
