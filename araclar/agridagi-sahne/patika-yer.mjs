// Patika karelerinin yeri: json'daki hattan (patika değişirse kareler de uyar). yer(ad, x, z) → o noktaya en yakın yol uzunluğu; kare(…) → studyo karesi
import fs from 'node:fs';
import path from 'node:path';
const J = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../ornek/veri/agridagi-yol.json'), 'utf8')), P = Object.fromEntries(J.patikalar.map((p) => [p.ad, p.n]));
export const duraklar = J.duraklar;
export const nokta = (ad, s) => { const n = P[ad]; for (let i = 1; i < n.length; i++) { const L = Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); if (s <= L || i === n.length - 1) { const t = Math.min(1, s / L); return [n[i - 1][0] + (n[i][0] - n[i - 1][0]) * t, n[i - 1][1] + (n[i][1] - n[i - 1][1]) * t, (n[i][0] - n[i - 1][0]) / L, (n[i][1] - n[i - 1][1]) / L]; } s -= L; } };
export const yer = (ad, x, z) => { let en = 1e9, r = 0, s = 0; const n = P[ad]; n.forEach((p, i) => { if (i) s += Math.hypot(p[0] - n[i - 1][0], p[1] - n[i - 1][1]); const d = Math.hypot(p[0] - x, p[1] - z); if (d < en) { en = d; r = s; } }); return r; };
export const kare = (baslik, ad, s, yan, yuk, ileri, bakY, fov = 60, ek = '') => { const [x, z, tx, tz] = nokta(ad, s), [bx, bz] = nokta(ad, s + ileri); return [baslik, x - tz * yan, yuk, z + tx * yan, bx, bakY, bz, fov, ek]; };
