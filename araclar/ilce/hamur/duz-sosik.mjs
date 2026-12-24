// Şoşik Kalesi'nin (Karlıca köyü) oturduğu kayalığın arazisi: köy karosunun 20 m'lik düğümleri, elle. Uygulayan: node araclar/hamur-arazi.mjs (duz.mjs bu dosyayı kendiliğinden toplar).
// Neden: 30 m'lik yükselti verisi batıdaki ve kuzeydeki ~50 m'lik dik yarı 53 derecelik tek bir yokuşa yayıyor; yar üstü 10–20 m çöküyor, dibi 20–30 m yükseliyor.
//   Yarın üst kenarı uydudan: x ≈ 16417–16436 (batı), (16436,8614) → (16477,8571) (kuzey). Dışında kalan düğümler dip kotuna iner, içindekiler düzlük kotuna çıkar; dik yüzü ornek/hamur-sosik.js çizer.
//   Kotlar TAHMİN: köyden çekilmiş bir fotoğrafta kale, kuzeydeki tepe ve yar boyunun oranı (kale 21 m görünüyor → yar ~50–60 m) ile uydudaki gölge boyu.
//   Kale zemini: yükselti verisinde kalenin yerindeki sahte "ev" düzlüğü (evDuzluk) kalkar, düğümler düz bir platforma oturur.
// Köy yolu (x ≤ 16346) ve evler (x ≤ 16385) dokunulan düğümlerin dışında: hamur-arazi.mjs düzeltilen alanın 40 m çevresinde yol ve ev düzeltmesini durdurduğundan alan kutusu
//   bilerek dardır (batıda ilk düğümden 40,000 m ötede biter; bu yüzden omuz 0,25 ve solma neredeyse sıfır).
const SATIR = { // z: [ilk x, kotlar (20 m arayla)…]; null: dokunma
  8560: [16420, 2208, 2209, 2211, 2212],
  8580: [16420, 2213, 2215, 2219, 2252],
  8600: [16400, 2216, 2221, 2222, 2282, 2268],
  8620: [16400, 2219, 2227, 2297, 2299, 2288],
  8640: [16400, 2222, 2230, 2300, 2304, 2300],
  8660: [16400, 2225, 2232, 2298.5, 2308.8, 2309.2, 2304],
  8680: [16400, 2227, 2234, 2297.5, 2309.4, 2310.6],
  8700: [16400, 2228, 2235, 2294.5],
  8720: [16400, 2229, 2236, 2291],
  8740: [16420, 2238, 2287],
};
const OMUZ = 0.25, SOLMA = 1e-13;
export const alanlar = Object.entries(SATIR).map(([z, [x0, ...h]]) => { const Z = +z, n = h.length - 1; return {
  p: [[x0 + OMUZ, Z - 0.2], [x0 + n * 20, Z - 0.2], [x0 + n * 20, Z + 0.2], [x0 + OMUZ, Z + 0.2]], omuz: OMUZ, solma: SOLMA,
  kot: (x) => { const t = Math.max(0, Math.min(n, (x - x0) / 20)), a = Math.min(n, Math.floor(t)), b = Math.min(n, a + 1); return h[a] + (h[b] - h[a]) * (t - a); } }; });
export const DUGUM = Object.entries(SATIR).flatMap(([z, [x0, ...h]]) => h.map((y, i) => [x0 + i * 20, +z, y])); // yalnız deneme (araclar/hamur-sosik-dene.mjs)
