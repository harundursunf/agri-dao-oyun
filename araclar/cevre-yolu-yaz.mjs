// Doğubayazıt'ın bölünmüş yollarındaki refüjler → ornek/veri/cevre-yolu.json (ornek/cevre-yolu.js okur). Yol verisi değişince yeniden koşulur: node araclar/cevre-yolu-yaz.mjs, ardından python araclar/cevre-yolu-ton.py (toprak ve çim ölçüsünü ekler)
// Refüj iki kolun iç kenarları arasında kalan yerdir: kolun kenarından karşı kolun kenarına kesit atılır; kesişen yolda, 90 cm'den dar yerde ve kavşakta kesilir.
// Kavşağa bakan burunlar uydudan ölçülen iki köşeyle biter (ornek/cevre-yolu-veri.js BURUN), uçlar yuvarlanır.
//   --dok: kesilen yerleri ve nedenini yazar · --katman <dosya>: denetim için çokgenleri [{ tur, p, renk }] olarak da yazar
import fs from 'node:fs';
const KOK = new URL('../ornek/', import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL('veri/' + f, KOK), 'utf8')), al = (f) => import(new URL(f, KOK));
const { MAHALLELER, mahalleVeriHazirla } = await al('mahalle.js'), { bazitYolVeri, bazitCatiVeri } = await al('bazit-yol.js'), { cevreYolDuzelt, BURUN, IGDIR_KENAR } = await al('cevre-yolu-veri.js');
const sehir = oku('sehir.json'); mahalleVeriHazirla(sehir, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`))); bazitYolVeri(sehir, oku('yol-ton.json')); bazitCatiVeri?.(sehir); cevreYolDuzelt(sehir);

const EN_AZ = 0.9, EN_COK = 34, r2 = (v) => Math.round(v * 100) / 100, DOK = process.argv.includes('--dok');
// refüjün uyduda açık olduğu yerler: refüj ekseninde iki uç (ara yolun genişliğinden fazlası ya da haritada ara yol yok)
const ACIK = [[-7149.5, -2518.9, -7134.4, -2522.4], [-6947.3, -2565.1, -6924.8, -2570.3], [-6760.6, -2608.1, -6735.3, -2613.9], [-6652.4, -2632.8, -6642.2, -2635.1], [-6538.5, -2659.3, -6530.7, -2661.1], [-6436, -2682.5, -6424.3, -2685.1], [-6038.3, -2770.3, -6021.2, -2774], [-5771, -2825.5, -5757.8, -2828.2],
  [-5372.4, -3583.2, -5368, -3562.6], [-5294.1, -3236.9, -5290.1, -3220.4], [-5691.2, -4966.8, -5688.5, -4954.6], [-5494, -4127.7, -5489.4, -4108.2], [-3471, -4101.6, -3459, -4102.2], [-3926, -4086.2, -3883, -4087], [-5217.3, -3920.6, -5197.3, -3927.6]];
// kendi biçimi olan adalar: [kesit: ax, az, bx, bz …]. Doğu kavşağının güneyindeki üçgen
const OZEL = [{ ad: 'ucgen', p: [-905, -4161.5, -893, -4161.5, -905, -4142.5, -904.2, -4142.5] }, { ad: 'bahce', p: [-5254.2, -2956.6, -5253.2, -2956.8, -5257.2, -2950, -5251.6, -2950.4, -5260.6, -2944, -5250.2, -2944.6, -5263.6, -2939, -5249, -2939.4, -5259, -2934.4, -5248, -2933.6] }];
// karşılıklı kenardan yanlış çıkan iki parça: birinin yerinde yukarıdaki bahçe var, öbürü yuvarlak dönüş adası (cevre-yolu-veri.js ADACIK)
const ATLA = [[-5250, -2943, 18], [-6081.7, -6671, 9]];
// haritadaki kolun iç kenarı uydudakinden ayrı: [kenarın kesildiği yer, sonrası]
const KENAR = [[-5463.7, -3993], IGDIR_KENAR];

const kol = sehir.yollar.filter((y) => y.tek && !y.halka && y.p.length >= 4 && y.s === 'ana' && !(y.g === 7 && y.p[1] < -6600) && !(y.p[0] > -912 && y.p[0] < -887 && y.p[1] > -4175 && y.p[1] < -4130)), kolS = new Set(kol), obur = [...sehir.yollar.filter((y) => !kolS.has(y) && y.s !== 'yaya' && !y.k), ...(sehir.yolDolgu ?? []).filter((y) => !y.kenar)];
// ---- kolları uç uca ekle ----
const uc = (y, son) => (son ? [y.p.at(-2), y.p.at(-1)] : [y.p[0], y.p[1]]), ayni = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.3, yon = (y, son) => { const p = y.p, i = son ? p.length - 2 : 2, L = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]); return [(p[i] - p[i - 2]) / L, (p[i + 1] - p[i - 1]) / L]; };
const sonra = new Map(), once = new Set(); for (const y of kol) { let en = 0.5, k = null; for (const q of kol) if (q !== y && !once.has(q) && ayni(uc(y, 1), uc(q, 0))) { const a = yon(y, 1), b = yon(q, 0), c = a[0] * b[0] + a[1] * b[1]; if (c > en) { en = c; k = q; } } if (k) { sonra.set(y, k); once.add(k); } }
// zincirin iç (sol) kenarı: çizilen şeridin kesitleriyle aynı (3 m arayla, komşu kesitlerin ortalama yönüyle)
const kenarlar = []; for (const y of kol) { if (once.has(y)) continue; const N = []; for (let q = y; q; q = sonra.get(q)) { const p = q.p, M = [[p[0], p[1]]]; for (let i = 2; i < p.length; i += 2) { const n = Math.max(1, Math.ceil(Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]) / 3)); for (let k = 1; k <= n; k++) M.push([p[i - 2] + ((p[i] - p[i - 2]) * k) / n, p[i - 1] + ((p[i + 1] - p[i - 1]) * k) / n]); }
    M.forEach((m, i) => { const a = M[Math.max(0, i - 1)], b = M[Math.min(M.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; N.push({ x: m[0] + (tz * q.g) / 2, z: m[1] - (tx * q.g) / 2, y: q }); }); }
  let E = []; for (const n of N) { const o = E.at(-1); if (o && Math.hypot(n.x - o.x, n.z - o.z) < 0.02) { o.y2 = n.y; continue; } E.push(n); }
  { const [k, p] = KENAR, i = E.findIndex((n, q) => Math.hypot(n.x - k[0], n.z - k[1]) < 3.2 && E[q + 1]?.z > n.z); if (i > 0) { E = E.slice(0, i); const son = E.at(-1).y; for (let q = 0; q < p.length; q += 2) E.push({ x: p[q], z: p[q + 1], y: son }); } }
  let s = 0; E.forEach((n, i) => { if (i) s += Math.hypot(n.x - E[i - 1].x, n.z - E[i - 1].z); n.s = s; }); E.boy = s; E.no = kenarlar.length; kenarlar.push(E); }
const yer = (E, s) => { s = Math.max(0, Math.min(E.boy, s)); let a = 0, b = E.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (E[m].s <= s) a = m; else b = m; } const p = E[a], q = E[b], L = q.s - p.s || 1, t = (s - p.s) / L; return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, tx: (q.x - p.x) / L, tz: (q.z - p.z) / L, y: p.y2 ?? p.y, s }; };
// parça ızgarası (32 m): kesit başına bütün yollara bakılmasın
const H = 32, izgara = (parcaL) => { const k = new Map(); for (const s of parcaL) for (let a = Math.floor(s.x0 / H); a <= Math.floor(s.x1 / H); a++) for (let c = Math.floor(s.z0 / H); c <= Math.floor(s.z1 / H); c++) { const n = a * 65536 + c; (k.get(n) ?? k.set(n, []).get(n)).push(s); } return k; };
const kutu = (ax, az, bx, bz, w, o) => ({ ...o, ax, az, bx, bz, x0: Math.min(ax, bx) - w, x1: Math.max(ax, bx) + w, z0: Math.min(az, bz) - w, z1: Math.max(az, bz) + w });
const kenarK = izgara(kenarlar.flatMap((E) => E.slice(1).map((q, i) => kutu(E[i].x, E[i].z, q.x, q.z, 0.5, { E, p: E[i], q })))), oburK = izgara(obur.flatMap((y) => { const L = []; for (let i = 2; i < y.p.length; i += 2) L.push(kutu(y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2 + 0.6, { y })); return L; }));
const izdus = (E, x, z) => { let en = null; for (let i = 1; i < E.length; i++) { const p = E[i - 1], q = E[i], dx = q.x - p.x, dz = q.z - p.z, L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / L2)), d = Math.hypot(p.x + dx * t - x, p.z + dz * t - z); if (!en || d < en.d) en = { d, s: p.s + t * (q.s - p.s) }; } return en; };
// (x, z)'den (nx, nz) yönünde karşı yöne akan ilk iç kenar
const isin = (kendi, x, z, tx, tz) => { const nx = tz, nz = -tx; let en = null; const x1 = x + nx * EN_COK, z1 = z + nz * EN_COK, bak = new Set(); for (let a = Math.floor((Math.min(x, x1) - 3) / H); a <= Math.floor((Math.max(x, x1) + 3) / H); a++) for (let c = Math.floor((Math.min(z, z1) - 3) / H); c <= Math.floor((Math.max(z, z1) + 3) / H); c++) { for (const g of kenarK.get(a * 65536 + c) ?? []) { if (g.E === kendi || bak.has(g)) continue; bak.add(g); const { E, p, q } = g, sa = (p.x - x) * tx + (p.z - z) * tz, sb = (q.x - x) * tx + (q.z - z) * tz; if ((sa > 0) === (sb > 0) || sb > sa) continue; const t = sa / (sa - sb), d = (p.x + (q.x - p.x) * t - x) * nx + (p.z + (q.z - p.z) * t - z) * nz; if (d < -3 || d > EN_COK || (en && d >= en.d)) continue; en = { d, E, s: p.s + t * (q.s - p.s), y: p.y2 ?? p.y }; } } return en; };
const yolda = (x, z, pay) => (oburK.get(Math.floor(x / H) * 65536 + Math.floor(z / H)) ?? []).find(({ y, ax, az, bx, bz }) => { const w = y.g / 2 + pay, dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz; if (L2 < 1e-9) return false; let t = ((x - ax) * dx + (z - az) * dz) / L2; if (y.dolgu && !y.halka && (t < 0 || t > 1)) return false; t = Math.max(0, Math.min(1, t)); return (ax + dx * t - x) ** 2 + (az + dz * t - z) ** 2 < w * w; })?.y ?? null;
const acikta = (x, z) => ACIK.find(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), t = ((x - ax) * dx + (z - az) * dz) / L; return t > 0 && t < L && Math.abs(((x - ax) * dz - (z - az) * dx) / L) < 9; });
// kesit: { a: kendi kenarı, b: karşı kenar } ya da neden olmadığı
function kesit(E, s) {
  const a = yer(E, s), k = isin(E, a.x, a.z, a.tx, a.tz); if (!k) return { yok: 'karsi' }; if (k.d < EN_AZ) return { yok: 'dar', d: k.d };
  if (a.y.kay || k.y.kay) return { yok: 'kavsak' };
  const b = { x: a.x + a.tz * k.d, z: a.z - a.tx * k.d }, A = acikta((a.x + b.x) / 2, (a.z + b.z) / 2); if (A) return { yok: 'acik', A };
  const n = Math.max(2, Math.ceil(k.d / 0.8)); for (let i = 0; i <= n; i++) { const t = Math.min(Math.max((k.d * i) / n, 0.15), k.d - 0.15), y = yolda(a.x + a.tz * t, a.z - a.tx * t, 0.05); if (y) return { yok: y.dolgu ? 'dolgu' : 'yol', y }; }
  return { a, b, d: k.d, E: k.E, sb: k.s };
}
const kosular = [];
for (const E of kenarlar) {
  let R = null; const bitir = (neden) => { if (R) { R.neden1 = neden; if (R.K.length > 2) kosular.push(R); } R = null; };
  let son = null; for (let s = 0; s <= E.boy + 1.9; s += 2) { const t = yer(E, s); if (t.tx * 0.9 + t.tz * 0.44 <= 0) { bitir({ yok: 'yon' }); son = null; continue; } const k = kesit(E, Math.min(s, E.boy));
    if (k.yok) { if (R) { let a = R.K.at(-1).s, b = Math.min(s, E.boy); for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (kesit(E, m).yok) b = m; else a = m; } const q = kesit(E, a); if (a > R.K.at(-1).s + 0.02) R.K.push({ ...q, s: a }); bitir(k); } son = { s, k }; continue; }
    if (R && k.E !== R.K.at(-1).E && Math.abs(k.d - R.K.at(-1).d) > 1.5) bitir({ yok: 'baska' });
    if (!R) { R = { E, K: [], neden0: son?.k ?? { yok: 'bas' } }; if (son) { let a = son.s, b = s; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (kesit(E, m).yok) a = m; else b = m; } if (b < s - 0.02) R.K.push({ ...kesit(E, b), s: b }); } }
    R.K.push({ ...k, s: Math.min(s, E.boy) }); son = null; }
  bitir({ yok: 'son' });
}
if (DOK) for (const R of kosular) { const f = (k) => `${k.a.x.toFixed(0)},${k.a.z.toFixed(0)}`, D = R.K.map((k) => k.d).sort((a, b) => a - b), n = (q) => q.yok + (q.y ? ` ${sehir.yollar.indexOf(q.y)} g${q.y.g}` : ''); console.log(f(R.K[0]), '→', f(R.K.at(-1)), 'boy', (R.K.at(-1).s - R.K[0].s).toFixed(0), 'en', D[0].toFixed(1), D[D.length >> 1].toFixed(1), D.at(-1).toFixed(1), '|', n(R.neden0), '|', n(R.neden1)); }

// ---- koşu → kesit çiftleri; burunlar ölçülen köşelere uzar ----
const burunU = BURUN.filter((b) => b[1] !== -905).map(([ad, ax, az, bx, bz]) => ({ ad, ax, az, bx, bz, kul: 0 }));
function ciftler(R) {
  let S = R.K.map((k) => ({ ax: k.a.x, az: k.a.z, bx: k.b.x, bz: k.b.z, s: k.s, sb: k.sb, F: k.E, d: k.d })); const kapali = [1, 1];
  for (const u of [0, 1]) {
    const e = u ? S.at(-1) : S[0], F = e.F; let en = null;
    for (const b of burunU) for (const t of [0, 1]) { const [px, pz, qx, qz] = t ? [b.bx, b.bz, b.ax, b.az] : [b.ax, b.az, b.bx, b.bz], i = izdus(R.E, px, pz), j = izdus(F, qx, qz), D = Math.abs(i.s - e.s) + Math.abs(j.s - e.sb); if (i.d > 4.5 || j.d > 4.5 || D > 60) continue; if (!en || i.d + j.d + D * 0.05 < en.q) en = { q: i.d + j.d + D * 0.05, b, sA: i.s, sB: j.s }; }
    if (!en) continue; en.b.kul++; const y = u ? -1 : 1, m = Math.max(1.5, e.d * 0.2), ic = S.filter((k) => (k.s - en.sA) * y > m && (en.sB - k.sb) * y > m); if (ic.length < 2) continue; const k = u ? ic.at(-1) : ic[0], n = Math.max(2, Math.ceil(Math.max(Math.abs(k.s - en.sA), Math.abs(k.sb - en.sB)) / 2)), B = [];
    for (let i = 0; i < n; i++) { const t = i / n, a = yer(R.E, en.sA + (k.s - en.sA) * t), b = yer(F, en.sB + (k.sb - en.sB) * t); B.push({ ax: a.x, az: a.z, bx: b.x, bz: b.z, s: a.s, sb: b.s, F }); } S = u ? [...ic, ...B.reverse()] : [...B, ...ic]; (R.burun ??= [])[u] = en.b;
  }
  return S.map((k) => [k.ax, k.az, k.bx, k.bz]);
}
// uçları yuvarla: uçtan t metrede iki köşe birbirine ρ − √(ρ² − (ρ − t)²) yaklaşır
const boyAl = (P) => { const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return L; };
function yuvarla(S, u, ro) {
  let T = u ? [...S].reverse() : S; const A = T.map((k) => [k[0], k[1]]), B = T.map((k) => [k[2], k[3]]), LA = boyAl(A), LB = boyAl(B), at = (P, L, s) => { let i = 1; while (i < P.length - 1 && L[i] < s) i++; const t = Math.min(1, Math.max(0, (s - L[i - 1]) / (L[i] - L[i - 1] || 1))); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t]; };
  const W = Math.hypot(T[0][2] - T[0][0], T[0][3] - T[0][1]), r = Math.min(ro, W / 2 - 0.02), Y = []; if (r < 0.1) return S;
  for (const q of W > 5 ? [0, 25, 50, 90] : [0, 22, 45, 67, 90]) { const g = (q * Math.PI) / 180, t = r * (1 - Math.cos(g)), i = r * (1 - Math.sin(g)), a = at(A, LA, t), b = at(B, LB, t), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[0] - a[0]) / L, nz = (b[1] - a[1]) / L; Y.push([a[0] + nx * i, a[1] + nz * i, b[0] - nx * i, b[1] - nz * i]); }
  T = [...Y, ...T.filter((_, i) => LA[i] > r + 0.05 && LB[i] > r + 0.05)]; return u ? T.reverse() : T;
}
// iki kenarı birlikte seyrelt (her iki yanda da sapma ≤ tol)
function seyrelt(S, tol) { const tut = new Uint8Array(S.length); tut[0] = tut[S.length - 1] = 1; const uz = (p, a, b, o) => { const dx = b[o] - a[o], dz = b[o + 1] - a[o + 1], L2 = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((p[o] - a[o]) * dx + (p[o + 1] - a[o + 1]) * dz) / L2)); return Math.hypot(a[o] + dx * t - p[o], a[o + 1] + dz * t - p[o + 1]); }, git = (a, b) => { let en = tol, k = -1; for (let i = a + 1; i < b; i++) { const d = Math.max(uz(S[i], S[a], S[b], 0), uz(S[i], S[a], S[b], 2)); if (d > en) { en = d; k = i; } } if (k > 0) { tut[k] = 1; git(a, k); git(k, b); } }; git(0, S.length - 1); return S.filter((_, i) => tut[i]); }
const parca = [], acikUc = []; let boy = 0;
const ekle = (S, bilgi) => { const T = seyrelt(yuvarla(yuvarla(S, 0, bilgi.r0), 1, bilgi.r1), 0.035); parca.push({ ...bilgi.ek, p: T.flat().map(r2) }); };
for (const R of kosular) {
  if (R.K.at(-1).s - R.K[0].s < 3) continue; { const a = R.K[0], b = R.K.at(-1), x = (a.a.x + a.b.x + b.a.x + b.b.x) / 4, z = (a.a.z + a.b.z + b.a.z + b.b.z) / 4; if (ATLA.some(([u, v, r]) => Math.hypot(x - u, z - v) < r)) continue; } const S = ciftler(R); boy += R.K.at(-1).s - R.K[0].s;
  // haritanın ucunda (bölünmüş yolun bittiği yer) ve köprü ağzında da uç kapanır
  ekle(S, { r0: R.burun?.[0] ? 1.6 : 2.4, r1: R.burun?.[1] ? 1.6 : 2.4, ek: {} });
}
for (const { p } of OZEL) { const S = []; for (let i = 0; i < p.length; i += 4) S.push(p.slice(i, i + 4)); const T = []; for (let i = 1; i < S.length; i++) for (let k = i === 1 ? 0 : 1; k <= 8; k++) T.push(S[i - 1].map((v, j) => v + ((S[i][j] - v) * k) / 8)); ekle(T, { r0: 1.2, r1: 0.4, ek: {} }); }
// ---- açık yerlerin asfaltı: refüjün iki ucu arasına kaplama (haritadaki ara yol dar ya da yok) ----
const dolgu = []; for (const [ax, az, bx, bz] of ACIK) { let en = null; for (const E of kenarlar) { const t = yer(E, 1); const i = izdus(E, (ax + bx) / 2, (az + bz) / 2); if (i.d > 6) continue; const y = yer(E, i.s); if (y.tx * 0.9 + y.tz * 0.44 <= 0) continue; if (!en || i.d < en.d) en = { d: i.d, E }; } if (!en) { console.log('açık yer: kol yok', ax, az); continue; }
  const sa = izdus(en.E, ax, az).s, sb = izdus(en.E, bx, bz).s, [s0, s1] = sa < sb ? [sa, sb] : [sb, sa], N = []; let g = 0; for (let i = 0; i <= 4; i++) { const a = yer(en.E, s0 - 1.6 + ((s1 - s0 + 3.2) * i) / 4), k = isin(en.E, a.x, a.z, a.tx, a.tz); if (!k) continue; g = Math.max(g, k.d); if (i === 0 || i === 4 || i === 2) N.push(r2(a.x + (a.tz * k.d) / 2), r2(a.z - (a.tx * k.d) / 2)); } dolgu.push([r2(g + 0.5), ...N]); }
dolgu.push([21, -6083.6, -6684.5, -6079.4, -6662.5]); // yuvarlak dönüş adasının dört köşesi asfalt
for (const b of burunU) if (!b.kul) console.log('burun kullanılmadı', b.ad, b.ax, b.az);
fs.writeFileSync(new URL('veri/cevre-yolu.json', KOK), JSON.stringify({ kaynak: 'araclar/cevre-yolu-yaz.mjs: refüj kesitleri [ax, az, bx, bz, …] (m), açık yerlerin asfaltı [en, x, z, …]', refuj: parca.map((q) => q.p), dolgu }));
const bay = fs.statSync(new URL('veri/cevre-yolu.json', KOK)).size; console.log(`refüj ${parca.length} parça, ${Math.round(boy)} m, ${parca.reduce((t, q) => t + q.p.length / 4, 0)} kesit, açık ${dolgu.length}; ${(bay / 1024).toFixed(1)} KB`);
const ki = process.argv.indexOf('--katman'); if (ki > 0) { const K = []; for (const q of parca) { const A = [], B = []; for (let i = 0; i < q.p.length; i += 4) { A.push(q.p[i], q.p[i + 1]); B.unshift(q.p[i + 2], q.p[i + 3]); } K.push({ tur: 'alan', p: [...A, ...B], renk: [255, 40, 200, 255], dolu: 20 }); } for (const [g, ...p] of dolgu) K.push({ tur: 'cizgi', p, renk: [255, 255, 0, 255], en: 2 }); fs.writeFileSync(process.argv[ki + 1], JSON.stringify(K)); }
