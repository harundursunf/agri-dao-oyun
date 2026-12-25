// Ölçülen sokak eksenlerini bina TABANLARININ arasındaki geçide alır (araclar/ilce-kipi.mjs koşar). Uydu eğik çekilmişse yüksek binanın damı sokağın üstüne düşer,
// görünen boşluğun ortası gerçek eksen değildir. Girdi: olculen-ham.json (mahalle-yol-olc.py), bina-son.json (dam + kat) → olculen.json (mahalle-kur.mjs okur).
// Yöntem: tabanların 0,5 m'lik uzaklık haritası; her sokakta 2 m'de bir −10…+10 m yan kayma seçenekleri, en ucuz sürekli çizgi (Viterbi). Geçide sığmayan sokak daralır.
import fs from 'node:fs'; import { binaZemini, parcaDonusum } from '../ornek/mahalle.js';
const ad = process.argv[2], K = new URL(`../ciktilar/mahalle/${ad}/`, import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL(f, K), 'utf8')), { default: AYAR } = await import(`./ilce/${process.env.ILCE}.mjs`), EL = await import(`./mahalle-el/${ad}.mjs`);
const Y = oku('olculen-ham.json'), hepsi = oku('yollar.json').yollar, [X0, Z0, X1, Z1] = oku('kutu.json'), P0 = { merkez: [0, 0], aci: 0 }, D = parcaDonusum(P0);
const T = oku('bina-son.json').binalar.map((b) => binaZemini({ egiklik: AYAR.egiklik }, P0, { p: b.p, kat: b.kat, zeminde: b.ek?.zeminde }, D));
const H = 0.5, W = Math.ceil((X1 - X0) / H), B = Math.ceil((Z1 - Z0) / H), ic = new Uint8Array(W * B);
for (const p of T) for (let j = Math.max(0, Math.floor((Math.min(...p.filter((_, i) => i % 2)) - Z0) / H)); j < B; j++) { const z = Z0 + (j + 0.5) * H, k = []; let alt = true; for (let i = 0, m = p.length - 2; i < p.length; m = i, i += 2) { if (p[i + 1] > z) alt = false; if (p[i + 1] > z !== p[m + 1] > z) k.push(p[i] + ((p[m] - p[i]) * (z - p[i + 1])) / (p[m + 1] - p[i + 1])); } if (alt) break; k.sort((a, b) => a - b); for (let q = 0; q + 1 < k.length; q += 2) for (let i = Math.max(0, Math.round((k[q] - X0) / H)); i < Math.min(W, Math.round((k[q + 1] - X0) / H)); i++) ic[j * W + i] = 1; }
const uzaklik = (hedef) => { const d = new Float32Array(W * B); for (let i = 0; i < d.length; i++) d[i] = ic[i] === hedef ? 0 : 99; const g = (i, j, a, b, m) => { if (i + a < 0 || i + a >= W || j + b < 0 || j + b >= B) return; const v = d[(j + b) * W + i + a] + m; if (v < d[j * W + i]) d[j * W + i] = v; }, c = H * Math.SQRT2;
  for (let j = 0; j < B; j++) for (let i = 0; i < W; i++) { g(i, j, -1, 0, H); g(i, j, 0, -1, H); g(i, j, -1, -1, c); g(i, j, 1, -1, c); } for (let j = B - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { g(i, j, 1, 0, H); g(i, j, 0, 1, H); g(i, j, 1, 1, c); g(i, j, -1, 1, c); } return d; };
const dis = uzaklik(1), ici = uzaklik(0), acik = (x, z) => { const i = Math.floor((x - X0) / H), j = Math.floor((z - Z0) / H); return i < 0 || j < 0 || i >= W || j >= B ? 9 : dis[j * W + i] - ici[j * W + i]; }; // + : en yakın duvara; − : duvarın içinde
const OF = Array.from({ length: 41 }, (_, i) => (i - 20) / 2), med = (a) => [...a].sort((p, q) => p - q)[a.length >> 1] ?? 0;
function kayma(p, g) { // 2 m'de bir en ucuz yan kayma
  const S = [0]; for (let i = 2; i < p.length; i += 2) S.push(S.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1])); const L = S.at(-1), N = Math.max(2, Math.round(L / 2)), yer = (s) => { let i = 1; while (i < S.length - 1 && S[i] < s) i++; const j = i * 2, t = (s - S[i - 1]) / (S[i] - S[i - 1] || 1); return [p[j - 2] + (p[j] - p[j - 2]) * t, p[j - 1] + (p[j + 1] - p[j - 1]) * t]; };
  const o = []; let on = null; const iz = [];
  for (let k = 0; k <= N; k++) { const s = (L * k) / N, [x, z] = yer(s), a = yer(Math.max(0, s - 5)), b = yer(Math.min(L, s + 5)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], c = OF.map((v) => acik(x + n[0] * v, z + n[1] * v)), M = c.map((q, i) => { const e = Math.max(0, g / 2 + 1 - q); return e * e * (q < 0 ? 3 : 1) + 0.035 * OF[i] ** 2; });
    if (!on) { on = M; iz.push(null); } else { const y = [], w = []; for (let i = 0; i < OF.length; i++) { let en = Infinity, e = 0; for (let j = Math.max(0, i - 3); j <= Math.min(OF.length - 1, i + 3); j++) { const v = on[j] + 1.6 * (OF[i] - OF[j]) ** 2; if (v < en) { en = v; e = j; } } y.push(en + M[i]); w.push(e); } on = y; iz.push(w); }
    o.push({ s, n, c }); }
  let i = on.indexOf(Math.min(...on)); for (let k = N; k >= 0; k--) { o[k].v = OF[i]; o[k].pay = o[k].c[i]; if (k) i = iz[k][i]; }
  return { S, o: o.map((q, k) => ({ ...q, v: o.slice(Math.max(0, k - 2), k + 3).reduce((a, r) => a + r.v, 0) / (Math.min(N, k + 2) - Math.max(0, k - 2) + 1) })) };
}
const key = (x, z) => Math.round(x * 5) + ',' + Math.round(z * 5), olc = new Set(Y.map((y) => y.i)), sabit = new Set(); // ölçülmeyen yola bağlı köşe yerinde kalır
for (const y of hepsi) if (!olc.has(y.i)) for (let i = 0; i < y.p.length; i += 2) sabit.add(key(y.p[i], y.p[i + 1]));
for (const y of Y) { const q = [y.p[0], y.p[1]]; for (let i = 2; i < y.p.length; i += 2) { const dx = y.p[i] - y.p[i - 2], dz = y.p[i + 1] - y.p[i - 1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / 9)); for (let t = 1; t <= n; t++) q.push(t === n ? y.p[i] : y.p[i - 2] + (dx * t) / n, t === n ? y.p[i + 1] : y.p[i - 1] + (dz * t) / n); } y.p = q; }
let top = 0, say = 0, enCok = 0; const ilk = Y.map((y) => y.p.slice()), dar = [];
for (let tur = 0; tur < 3; tur++) {
  const dug = new Map(); for (const y of Y) { const { S, o } = kayma(y.p, y.g); S.forEach((s, i) => { const e = o[Math.round((s / (S.at(-1) || 1)) * (o.length - 1))], k = key(y.p[i * 2], y.p[i * 2 + 1]); if (!dug.has(k)) dug.set(k, []); dug.get(k).push([e.n, e.v]); });
    if (tur === 2 && !EL.GENIS?.[y.i]) { const c = o.map((q) => q.pay).sort((a, b) => a - b)[Math.floor(o.length * 0.25)], g = Math.max(3.5, Math.floor((2 * c - 1.4) * 2) / 2); if (g < Math.min(7, y.g)) { y.gOlc = g; y.guven = 1; dar.push(`${y.i}:${g}`); } else if (y.guven > 0.5 && y.gOlc > 2 * c - 1) y.guven = 0; } }
  // düğüm: ona gelen bütün sokakların istediği yan kaymayı en az hatayla karşılayan tek yer (köşeler ortak kalır)
  const yer = new Map(); for (const [k, L] of dug) { let a = 0.25, b = 0, c = 0.25, e = 0, f = 0; for (const [[nx, nz], v] of L) { a += nx * nx; b += nx * nz; c += nz * nz; e += nx * v; f += nz * v; } const d = a * c - b * b; yer.set(k, sabit.has(k) ? [0, 0] : [((e * c - f * b) / d) * 1.2, ((a * f - b * e) / d) * 1.2]); }
  Y.forEach((y, n) => { const o = ilk[n]; y.p = y.p.map((v, i) => { const e = i & ~1, m = yer.get(key(y.p[e], y.p[e + 1])), dx = y.p[e] + m[0] - o[e], dz = y.p[e + 1] + m[1] - o[e + 1], t = Math.min(1, 8 / (Math.hypot(dx, dz) || 1)); return Math.round((o[i] + (i & 1 ? dz : dx) * t) * 100) / 100; }); }); // ölçülen yerden en çok 8 m
}
Y.forEach((y, n) => { for (let i = 0; i < y.p.length; i += 2) { const d = Math.hypot(y.p[i] - ilk[n][i], y.p[i + 1] - ilk[n][i + 1]); top += d; say++; enCok = Math.max(enCok, d); } });
fs.writeFileSync(new URL('olculen.json', K), JSON.stringify(Y)); console.log(`eksen taban arasına: ${Y.length} sokak, ortalama ${(top / say).toFixed(1)} m, en çok ${enCok.toFixed(1)} m; daralan ${dar.join(' ') || 'yok'}`);
