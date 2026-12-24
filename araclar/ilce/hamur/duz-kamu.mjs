// Yamaçtaki dört okul ile futbol sahasının (ornek/hamur-kamu.js) altı: gerçekte setlenmiş düzlükler; 30 m'lik yükselti verisi bunları tek yokuş gösteriyor (okul altında 7–12 m fark, sahada 6 m).
// Her taban, kendi ham arazisinin en iyi oturan düzlemine alınır; eğimin yalnız PAY kadarı kalır (kot ortalaması değişmez, kazı ve dolgu eşitlenir). Uygulayan: node araclar/hamur-arazi.mjs
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '../../..'), h_ = path.join(KOK, 'ciktilar/onbellek/hamur/duz-oncesi-yakin.bin'), Y = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/hamur/meta.json'), 'utf8')).yakin;
const H = new Float32Array(new Uint8Array(fs.readFileSync(fs.existsSync(h_) ? h_ : path.join(KOK, 'ornek/veri/hamur/yakin.bin'))).buffer), icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const YER = [
  { ad: 'saha ve tribün', pay: 0.12, omuz: 12, solma: 18, p: [[-484.4, 1089.8], [-417.5, 1112.5], [-464, 1211.5], [-530.3, 1186.3], [-526.4, 1155.4], [-513, 1124.4]] },
  { ad: 'okul1', p: [[-641, 972.5], [-627, 944.5], [-666.8, 922.6], [-681.8, 950.7]] },
  { ad: 'okul2', p: [[-673.8, 1022.4], [-663.2, 996.1], [-715.3, 961.7], [-729.6, 997.5], [-689, 1015]] },
  { ad: 'okul3', p: [[-507, 1081], [-501.6, 1083.2], [-482.8, 1052.9], [-522.2, 1030.2], [-540.9, 1060.4]] },
  { ad: 'okul4', ek: -1.4, p: [[-497.3, 1031.5], [-487.8, 1031.4], [-445.7, 992.8], [-468, 968.5], [-513.9, 1013.4]] },
];
export const alanlar = YER.map(({ p, ek = 0, pay = 0.2, omuz = 11, solma = 16 }) => { // en iyi oturan düzlem: y = a + b·x + c·z (8 m'lik örnekler)
  const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), O = []; for (let x = Math.min(...xs); x <= Math.max(...xs); x += 8) for (let z = Math.min(...zs); z <= Math.max(...zs); z += 8) if (icinde(x, z, p)) { const fx = (x - Y.x0) / Y.dx, fz = (z - Y.z0) / Y.dz, i = Math.floor(fx), j = Math.floor(fz), s = fx - i, t = fz - j, k = j * Y.nx + i; O.push([x, z, (H[k] * (1 - s) + H[k + 1] * s) * (1 - t) + (H[k + Y.nx] * (1 - s) + H[k + Y.nx + 1] * s) * t]); }
  const n = O.length, or = [0, 1, 2].map((e) => O.reduce((t, q) => t + q[e], 0) / n); let xx = 0, xz = 0, zz = 0, xy = 0, zy = 0; for (const q of O) { const a = q[0] - or[0], b = q[1] - or[1], c = q[2] - or[2]; xx += a * a; xz += a * b; zz += b * b; xy += a * c; zy += b * c; }
  const D = xx * zz - xz * xz, b = (xy * zz - zy * xz) / D, c = (zy * xx - xy * xz) / D; return { p, omuz, solma, kot: (x, z) => or[2] + ek + pay * (b * (x - or[0]) + c * (z - or[1])) }; });
// Yol düzeltmesi düzlüğün yola yakın köşesini 3–6 m aşağı çekiyordu: yol yüzeyine değmeyen (asfaltın kenarından 15 m'den uzak) düğümler düzlükte kalır.
const YOL = JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri/hamur/sehir.json'), 'utf8')).yollar.filter((r) => r.p.some((v, i) => !(i % 2) && v > -900 && v < -300 && r.p[i + 1] > 800 && r.p[i + 1] < 1350));
const parca = (x, z, a, b, c, d) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); };
export const dokunma = (x, z) => x > -760 && x < -390 && z > 900 && z < 1240 && alanlar.some(({ p, omuz }) => icinde(x, z, p) || p.some((q, i) => { const s = p[(i + 1) % p.length]; return parca(x, z, ...q, ...s) < omuz; })) && !YOL.some((r) => { for (let i = 2; i < r.p.length; i += 2) if (parca(x, z, r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1]) < r.g / 2 + 15) return true; return false; });
