// Ağrı Dağı (Büyük ve Küçük Ağrı): ortak sabitler ve yardımcılar (saf sayı; THREE yok, tarayıcısız da çalışır). Bölgenin kurucusu agridagi.js.
// Yükselti: Copernicus GLO-30 → veri/dag.bin (45 m, eskiden beri oyunda). DEĞİŞTİRİLMEZ: kamplar, kayak yamacı, at parkuru, patikalar ve şantiye ona oturur.
// Resmî yükseklik 5.137 m (HGM / TDF); yükselti verisinde zirve 5.114 m, Küçük Ağrı 3.886 m.
import { smo, rastgele, gurultu, kutuda, yolUzaklikKur, izgaraOku } from './tendurek-yer.js';
export { smo, rastgele, gurultu, kutuda, yolUzaklikKur, izgaraOku };
export const AGRIDAGI = { x: 14603, z: -20135, yukle: 2500, birak: 5500 }; // Büyük Ağrı zirvesi; oyuncu KUTU'ya "yukle" metreden yakınken kurulur, "birak"tan uzakta silinir
export const KUCUK = { x: 24501, z: -14195 }; // Küçük Ağrı zirvesi
export const AGRIDAGI_KUTU = { x0: 6100, z0: -25490, x1: 28459.989939637827, z1: -8840, dx: 44.989939637826964, dz: 45, nx: 498, nz: 371 }; // meta.json ekler.dag ile aynı
// Büyük Ağrı'nın kuzeydoğu yüzündeki derin yarık: zirvenin altından kutunun kuzey kenarına (yükselti verisinde eğim 77°'ye varıyor)
export const UCURUM = { x0: 13800, z0: -25400, x1: 19000, z1: -20000 };
// Şantiyenin kazılan kutusu (sahne.js kazi): burada zemini kazi.js çizer, dağ ağında delik kalır. Kutu dağ ızgarasının çizgilerine yuvarlanır
const _h = (v, o, d) => o + Math.round((v - o) / d) * d, K = AGRIDAGI_KUTU;
export const KAZI = { x0: _h(7810, K.x0, K.dx), z0: _h(-13090, K.z0, K.dz), x1: _h(7990, K.x0, K.dx), z1: _h(-12910, K.z0, K.dz) };
// Oyunda bugün var olan yerler (dag.js DAG_NOKTALAR ile aynı): yerleri değişmez, r içine iri kaya, yarık, yeni eşya konmaz
export const KORU = [
  { ad: 'eli', x: 11183, z: -11810, r: 90 }, { ad: 'kamp1', x: 13083, z: -16435, r: 60 }, { ad: 'kamp2', x: 14033, z: -18748, r: 45 }, { ad: 'kayak', x: 14223, z: -19210, r: 60 },
  { ad: 'zirveYakin', x: 14413, z: -19673, r: 40 }, { ad: 'zirve', x: 14603, z: -20135, r: 45 }, { ad: 'kucukAgriEtek', x: 22401, z: -11395, r: 60 }, { ad: 'kucukAgriZirve', x: 24501, z: -14195, r: 40 },
];
export const korunan = (x, z, pay = 0) => KORU.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + pay) || kutuda(KAZI, x, z, -30 - pay);
export const KAR_SINIRI = 3900; // m: kayak buradan yukarıda yapılır (dag.js KAR_SINIR_Y); bunun üstünde kayak yamacı yazın da karlı kalmalı
export const kutuUzak = (x, z) => Math.hypot(Math.max(K.x0 - x, 0, x - K.x1), Math.max(K.z0 - z, 0, z - K.z1)); // kutuya uzaklık (içinde 0)
// Mevsimlik kar: şehirde kar yokken de dağın yukarısı karlıdır. Gölgelendiricilere bağlanan ortak değer (three.js uniform biçimi): bu yüksekliğin (m) üstünde kar kalır.
// Yaz: 9000 = yok (yalnız uydudaki kalıcı buz ve kayak yamacı). Yağan kar (HAVA_U.kar) ayrıca işler; ikisinin büyüğü alınır. Yükseklikler oyun için seçildi, ölçüm değil.
export const MEVSIM_KAR = { value: 9000 };
export const mevsimKari = (ctx) => { const m = ctx?.hava?.durum?.().mevsim; if (m) MEVSIM_KAR.value = { kis: 2300, ilkbahar: 3000, sonbahar: 4000 }[m] ?? 9000; };
