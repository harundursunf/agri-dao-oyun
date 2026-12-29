// Esnemez. Esri ve Bing karşılaştırma karelerinden elle okunan taşlı şeritler.
// Eksenler ve yaklaşık yarı genişlikler metre. Tek tek taşların konumu ve boyu temsili.
// Keskin yüzlerin çizgileri ayrıca koy-zemin-yaz.mjs'den gelir, zeminle birlikte işlenir. Kayaları koy-kaya.js çizer.

export const ESNEMEZ = 'k2292610116';
export const SERIT = [
  // Doğu: iki paralel taş sırası, arada yeşil oluk ve daha doğuda seyrek döküntü.
  [42, 1, [-18826, 6065], [-18847, 6150], [-18858, 6190], [-18850, 6250], [-18840, 6320]],
  [38, 0.64, [-18862, 6119], [-18883, 6155], [-18878, 6170]],
  [31, 0.57, [-18861, 6221], [-18885, 6262]],
  [21, 0.74, [-18798, 6086], [-18796, 6180], [-18762, 6243], [-18744, 6318]],
  [39, 0.64, [-18602, 6077], [-18582, 6142], [-18548, 6220]],
  // Batıdaki tepenin iki omzu, çayıra inen kuzeybatı sırtı ve yolun altı.
  [35, 1, [-19509, 6100], [-19502, 6052], [-19462, 6025], [-19403, 6000], [-19385, 5972]],
  [39, 0.75, [-19470, 6079], [-19434, 6096], [-19402, 6140], [-19384, 6174]],
  [27, 0.94, [-19700, 5960], [-19646, 5909], [-19608, 5880], [-19546, 5844]],
  [29, 0.83, [-19686, 5884], [-19660, 5827], [-19626, 5803]],
  [24, 0.88, [-19530, 6246], [-19489, 6269], [-19452, 6323], [-19405, 6360]],
  [32, 0.73, [-19720, 6283], [-19668, 6335], [-19620, 6323]],
  [26, 0.62, [-19562, 6376], [-19512, 6408], [-19476, 6440]],
  // Güneydoğudaki yarığın çevresi.
  [34, 0.96, [-19120, 6280], [-19109, 6343], [-19091, 6392], [-19066, 6413]],
  [33, 1, [-19033, 6318], [-19070, 6355], [-19040, 6440], [-19014, 6464]],
];

// Taşlık şeritlerin yoğunluk haritası (0..1); aynı değer zeminin rengini, kayaları ve yakın çakılı yönetir. serit: [[yarı en, yoğunluk, [x, z], …], …]. İlk sorulduğunda kurulur.
export function taslikKur(serit) {
  const A = 4; let X = Infinity, Z = Infinity, X1 = -Infinity, Z1 = -Infinity, alan = null; for (const [r, , ...n] of serit) for (const [x, z] of n) { X = Math.min(X, x - r); Z = Math.min(Z, z - r); X1 = Math.max(X1, x + r); Z1 = Math.max(Z1, z + r); }
  X = Math.floor(X / A - 1) * A; Z = Math.floor(Z / A - 1) * A; const N = Math.ceil((X1 - X) / A) + 2, S = Math.ceil((Z1 - Z) / A) + 2;
  const kur = () => { alan = new Uint8Array(N * S);
    for (const [r, yog, ...n] of serit) for (let k = n.length > 1 ? 1 : 0; k < n.length; k++) { const [x, z] = n[Math.max(0, k - 1)], [u, v] = n[k], dx = u - x, dz = v - z;
      for (let j = Math.floor((Math.min(z, v) - r - Z) / A); j <= (Math.max(z, v) + r - Z) / A; j++) for (let i = Math.floor((Math.min(x, u) - r - X) / A); i <= (Math.max(x, u) + r - X) / A; i++) {
        const a = X + i * A - x, b = Z + j * A - z, t = Math.min(1, Math.max(0, (a * dx + b * dz) / (dx * dx + dz * dz || 1))), f = Math.max(0, 1 - ((a - dx * t) ** 2 + (b - dz * t) ** 2) / (r * r)); alan[j * N + i] = Math.max(alan[j * N + i], Math.round(255 * yog * f * f)); } } };
  const pay = (x, z) => { const i = Math.round((x - X) / A), j = Math.round((z - Z) / A); if (i < 0 || i >= N || j < 0 || j >= S) return 0; if (!alan) kur(); return alan[j * N + i] / 255; };
  pay.karo = (x, z, boy) => x + boy >= X && x < X + N * A && z + boy >= Z && z < Z + S * A;
  pay.kutu = [X, Z, X + N * A, Z + S * A]; return pay;
}
export const esnemezTaslik = () => taslikKur(SERIT);
