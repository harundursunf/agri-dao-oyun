// Doğubayazıt'ın yolları (yalnız bu ilçede; ornek.js mahalle verisinden hemen sonra çağırır). sehir.yollar'a şunları işler:
//   y.ton: uydudan ölçülmüş renk (veri/yol-ton.json, araclar/yol-ton-olc.py; 25 m'ye bir harf) → sahne.js yolu bu tonda döşer
//   y.tek: bölünmüş yolun tek yönlü kolu → trafik ve yol tarifi ters yönden girmez (y.ty ayrıdır: refüjü ve kaldırımı refuj.js'in çizdiği cadde)
//   y.yt: çizgi düzeni (yol-malzeme.js YOL_TUR)
import { YOL_TUR } from './yol-malzeme.js';

export const yolAnahtar = (p) => [p[0], p[1], p[p.length - 2], p[p.length - 1]].map(Math.round).join(',');
const boyu = (p) => { let L = 0; for (let i = 2; i < p.length; i += 2) L += Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return L; };
function yerinde(p, s) { for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, L = Math.hypot(dx, dz); if (L < 0.01) continue; if (s <= L || i >= p.length - 2) { const t = Math.min(1, s / L); return [ax + dx * t, az + dz * t, dx / L, dz / L]; } s -= L; } return [p[0], p[1], 1, 0]; }

// karşı kolu solunda 8–32 m ötede olan ana yol = bölünmüş yolun bir kolu; kendi üstüne kapanan ana yol = dönel kavşak
export function kollariBul(yollar) {
  const ana = yollar.filter((y) => y.s === 'ana' && !y.k && y.g >= 7 && y.p?.length >= 4 && !y.ty), kol = new Set(), gobek = new Set();
  for (const y of ana) {
    const p = y.p, n = p.length; if (n > 8 && Math.hypot(p[0] - p[n - 2], p[1] - p[n - 1]) < 1) { gobek.add(y); continue; }
    const L = boyu(p); let var_ = 0;
    for (const f of [0.15, 0.35, 0.5, 0.65, 0.85]) {
      const [x, z, tx, tz] = yerinde(p, L * f);
      if (ana.some((q) => { if (q === y) return false; for (let i = 2; i < q.p.length; i += 2) { const ax = q.p[i - 2], az = q.p[i - 1], ex = q.p[i] - ax, ez = q.p[i + 1] - az, l = Math.hypot(ex, ez); if (l < 0.01 || (ex * tx + ez * tz) / l > -0.9) continue; const t = ((x - ax) * ex + (z - az) * ez) / (l * l); if (t < -0.02 || t > 1.02) continue; const m = (ax + ex * t - x) * tz - (az + ez * t - z) * tx; if (m > 7 && m < 32) return true; } return false; })) var_++;
    }
    if (var_ >= 3) kol.add(y);
  }
  return { kol, gobek };
}
const KAVSAK = [-5425, -3843, 40]; // Iğdır kavşağının dönel yolu altı parça hâlinde

export function bazitYolVeri(sehir, veri) {
  if (!Array.isArray(sehir?.yollar)) return null;
  const T = veri?.yollar ?? {}; let ton = 0;
  for (const y of sehir.yollar) {
    const t = y.p?.length >= 4 && !y.k ? T[yolAnahtar(y.p)] : null; if (!t) continue;
    let son = /[a-z]/.exec(t)[0], s = ''; for (const c of t) { if (c !== '.') son = c; s += son; } y.ton = s; ton++; // ölçüsüz parça komşusunun tonunu alır
  }
  const { kol, gobek } = kollariBul(sehir.yollar), sehirler = /Yolu$/; let tek = 0;
  for (const y of sehir.yollar) {
    if (!y.p) continue; const n = y.p.length, halka = gobek.has(y) || (y.s === 'ana' && [0, n - 2].every((i) => Math.hypot(y.p[i] - KAVSAK[0], y.p[i + 1] - KAVSAK[1]) < KAVSAK[2])), kopru = y.k && y.ad === 'Doğubayazıt Çevre Yolu';
    if (halka) Object.assign(y, { tek: 1, yt: YOL_TUR.cadde });
    else if (kol.has(y) || kopru) Object.assign(y, { tek: 1, yt: y.ad?.startsWith('Doğubayazıt - ') && sehirler.test(y.ad) ? YOL_TUR.bolunmus : YOL_TUR.cevre });
    else if (y.ton && !y.ty && (y.s === 'ana' || y.s === 'ara')) { const o = [...y.ton].reduce((a, c) => a + c.charCodeAt(0) - 97, 0) / y.ton.length; if (o >= 16.5) y.yt = YOL_TUR.cadde; } // ağarmış, tozlu caddede çizgi kalmamış (v03, v05)
    if (y.tek) tek++;
  }
  return { ton, tek };
}

// Eğik çatıların rengi: uydudan puslu ve soluk okunmuştu (ortalama 168, 110, 99); kullanıcının videolarında (v07, v12) aynı çatılar canlı bordo ve kırmızı sac.
// Kırmızımsı olan koyulup doygunlaşır, maviye biraz kayar (boya tuğla değil); öbür renklerin yalnız pusu açılır.
const no2 = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
const bozucu = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
export function catiCanlandir(renk, x = 0, z = 0) {
  if (!/^#[0-9a-f]{6}$/i.test(renk ?? '')) return renk;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(renk.slice(i, i + 2), 16)), l = 0.3 * r + 0.59 * g + 0.11 * b, kr = r - Math.max(g, b), h = bozucu(x, z);
  if (kr < 18) { const k = Math.max(r, g, b) - Math.min(r, g, b) > 16 ? 1.45 : 1.1, L = l * 0.93; return '#' + [r, g, b].map((v) => no2(L + (v - l) * k)).join(''); }
  const k = Math.min(1, kr / 48), L = l * (0.86 - 0.22 * k) * (0.86 + 0.26 * h), G = L + (Math.min(g, b) - l) * (1 + 0.25 * k); // h: çatıdan çatıya boyanın yaşı
  return '#' + no2(L + (r - l) * (1 + 0.55 * k)) + no2(G) + no2(G * (0.98 + 0.12 * (1 - h)) + 3 * k);
}
export function bazitCatiVeri(sehir) {
  let n = 0; for (const b of sehir?.binalar ?? []) { const e = b.ek; if (!e?.catiRenk || !e.cati || e.cati === 'duz') continue; const y = catiCanlandir(e.catiRenk, b.p[0], b.p[1]); if (y !== e.catiRenk) { e.catiRenk = y; n++; } } return n;
}
