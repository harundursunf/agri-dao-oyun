// node araclar/mahalle-kur.mjs <ad> [--yol] : uydudan ölçülen sokak ve binalardan veri/mahalle/<ad>.json kurar (dosyayı baştan yazar). --yol: yalnız sokak ağını ciktilar'a döker.
// Girdiler: ciktilar/mahalle/<ad>/olculen.json (mahalle-yol-olc.py), bina-son.json (mahalle-bina-olc.py), yesil.json (mahalle-yesil-olc.py), araclar/mahalle-el/<ad>.mjs (elle düzeltme).
// Ölçü ağı doğrudan dünya koordinatıdır (merkez 0,0; açı 0): u = x (doğu), v = z (güney).
import fs from 'node:fs';
import * as M from '../ornek/mahalle.js';
const ad = process.argv[2], EL = await import(`./mahalle-el/${ad}.mjs`), K = new URL(`../ciktilar/mahalle/${ad}/`, import.meta.url), VERI = new URL('../ornek/veri/', import.meta.url);
const oku = (f) => JSON.parse(fs.readFileSync(new URL(f, VERI), 'utf8')), ara = (f) => JSON.parse(fs.readFileSync(new URL(f, K), 'utf8'));
const ham = oku('sehir.json').yollar, r2 = (v) => Math.round(v * 100) / 100, r1 = (v) => Math.round(v * 10) / 10;
const onceki = M.MAHALLELER.filter((q) => q !== ad && q !== 'yollar').map((q) => oku(`mahalle/${q}.json`)), S0 = { yollar: structuredClone(ham) }; M.yollariDuzelt(S0, structuredClone(onceki));
// SO: oyunda bu mahalleden önce uygulananların hâli. Sonraki bir mahalle aynı yolu değiştirdiyse S0'ın köşe sayısı tutmaz; 'sil' az kalırsa yolun eski ucu geri gelir
const SO = { yollar: structuredClone(ham) }; { const n = M.MAHALLELER.indexOf(ad); M.yollariDuzelt(SO, structuredClone(n < 0 ? onceki : M.MAHALLELER.slice(0, n).map((q) => oku(`mahalle/${q}.json`)))); }
// S1: refüjlü caddeler kurulmadan önceki hâl. Caddeye bağlanan uç bu hâliyle yazılır; caddeleriKur onu kolla birlikte taşır
const S1 = { yollar: structuredClone(ham) }; M.yollariDuzelt(S1, structuredClone(onceki).map((m) => ({ ...m, caddeler: [] })));
const cift = (p) => { const o = []; for (let i = 0; i < p.length; i += 2) o.push([p[i], p[i + 1]]); return o; };
// ---------------- sokaklar ----------------
const sokaklar = [], uc = (n) => { const p = ham[n].p; return [p[0], p[1], p[p.length - 2], p[p.length - 1]]; };
for (const y of ara('olculen.json')) {
  let p = cift(EL.TAM[y.i] ?? y.p); { const o = cift(y.p); for (const [i, k] of [[0, 0], [p.length - 1, o.length - 1]]) if (EL.TAM[y.i] && Math.hypot(p[i][0] - o[k][0], p[i][1] - o[k][1]) < 1.2) p[i] = o[k]; } // elle yazılan uç, ortak köşenin tam yerine
  if (EL.UC?.[y.i]) { const [e, x, z] = EL.UC[y.i]; p[e === 'bas' ? 0 : p.length - 1] = [x, z]; }
  const s = EL.SON[y.i], q = EL.SIRA[y.i];
  if (s) p = [...p.slice(0, -s.sil), ...cift(s.p)];
  if (q) { const yer = ([x, z]) => p.findIndex((v) => Math.hypot(v[0] - x, v[1] - z) < 0.8), i = yer(q.bas), j = yer(q.son); if (i < 0 || j < 0) throw new Error('köşe yok ' + y.i); p = [...p.slice(0, i + 1), ...cift(q.p), ...p.slice(j)]; }
  if (EL.SONA?.[y.i]) { const e = cift(EL.SONA[y.i]), i = p.findIndex((v) => Math.hypot(v[0] - e[0][0], v[1] - e[0][1]) < 1.5); if (i < 0) throw new Error('köşe yok ' + y.i); p = [...p.slice(0, i), ...e]; }
  for (const a of cift(EL.ARAYA[y.i] ?? [])) { let en = [Infinity]; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], dx = p[i][0] - ax, dz = p[i][1] - az, t = Math.max(0, Math.min(1, ((a[0] - ax) * dx + (a[1] - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + dx * t - a[0], az + dz * t - a[1]); if (d < en[0]) en = [d, i]; } p.splice(en[1], 0, a); if (en[0] > 3) console.warn('araya eklenen köşe eksenden', en[0].toFixed(1), 'm uzakta:', y.i); }
  { const a = S0.yollar[y.i].p, b = S1.yollar[y.i].p; for (const [k, i] of [[0, 0], [a.length - 2, p.length - 1]]) { const l = k ? b.length - 2 : 0; if (Math.hypot(a[k] - b[l], a[k + 1] - b[l + 1]) > 0.02 && Math.hypot(p[i][0] - a[k], p[i][1] - a[k + 1]) < 0.3) p[i] = [b[l], b[l + 1]]; } }
  const g = EL.GENIS?.[y.i] ?? EL.ASFALT[y.i] ?? (y.guven > 0.5 ? Math.max(3.5, Math.min(7, Math.round(y.gOlc * 2) / 2)) : y.g);
  sokaklar.push({ not: `yol ${y.i}`, eski: uc(y.i), uc: 'bas', sil: Math.max(S0.yollar[y.i].p.length, ham[y.i].p.length, SO.yollar[y.i].p.length) / 2, p: p.flat().map(r2), ...(g !== y.g ? { g } : {}), ...(EL.YUZEY?.[y.i] ? { s: EL.YUZEY[y.i] } : {}), sabit: 1 });
}
for (const e of EL.EK) sokaklar.push({ ...e, not: `yol ${e.eski}`, eski: uc(e.eski) });
for (const n of EL.KALDIR ?? []) { const i = sokaklar.findIndex((e) => e.not === `yol ${n}`); if (i >= 0) sokaklar.splice(i, 1); }
const kaldir = (EL.KALDIR ?? []).map((n) => ({ not: `yol ${n}`, eski: uc(n), kaldir: 1 })); // gerçekte olmayan yol: aşağıda köşe oturtma bittikten sonra eklenir
for (const e of EL.YENI) sokaklar.push({ yeni: 1, not: 'haritada olmayan sokak', ...e, sabit: 1 });
{ // elle yazılan ortak köşe (0,1 m yuvarlak) bağlandığı yolun ucuyla birebir aynı sayı olsun; yoksa yol ağı kopar
  const uclar = sokaklar.filter((e) => !e.yeni).flatMap((e) => (e.eski && EL.EK.some((q) => uc(q.eski).join() === e.eski.join()) ? [e.p.slice(0, 2)] : [e.p.slice(0, 2), e.p.slice(-2)])), sabitK = S0.yollar.filter((_, i) => !sokaklar.some((e) => e.not === `yol ${i}`)).flatMap((y) => cift(y.p)); let oturan = 0;
  const yakinK = (L, x, z) => { let en = [0.15]; for (const q of L) { const d = Math.hypot(q[0] - x, q[1] - z); if (d < en[0]) en = [d, q]; } return en[1]; };
  for (const e of sokaklar) for (let i = 0; i < e.p.length; i += 2) { const ucu = i === 0 || i === e.p.length - 2, q = yakinK(sabitK, e.p[i], e.p[i + 1]) ?? yakinK(uclar, e.p[i], e.p[i + 1]) ?? (e.yeni && ucu ? yakinK(sokaklar.filter((o) => o !== e).flatMap((o) => cift(o.p)), e.p[i], e.p[i + 1]) : null); if (q && (q[0] !== e.p[i] || q[1] !== e.p[i + 1])) { e.p[i] = q[0]; e.p[i + 1] = q[1]; oturan++; } }
  if (oturan) console.log('birebir oturtulan köşe', oturan);
}
sokaklar.push(...kaldir);
const J = { ad: EL.MAHALLE, not: 'araclar/mahalle-kur.mjs üretir; elle değiştirme', egiklik: { aci: 0, k: 0.26 }, sokaklar, parcalar: [] };
const sehir = { yollar: structuredClone(ham) }; M.yollariDuzelt(sehir, [...structuredClone(onceki), structuredClone(J), oku('mahalle/yollar.json')]); for (const y of sehir.yollar) if (y.kaldir) y.p = [];
// kopuk uç: başka bir yolla ortak köşesi olan uç hâlâ ortak mı
{ const say = (Y) => { const m = new Map(); for (const y of Y) for (const [x, z] of cift(y.p)) { const k = Math.round(x * 5) + ',' + Math.round(z * 5); m.set(k, (m.get(k) ?? 0) + 1); } return (x, z) => { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += m.get(Math.round(x * 5) + a + ',' + (Math.round(z * 5) + b)) ?? 0; return n; }; };
  const T0 = { yollar: structuredClone(ham) }; M.yollariDuzelt(T0, [...structuredClone(onceki), oku('mahalle/yollar.json')]); const n0 = say(T0.yollar), n1 = say(sehir.yollar); let bagli = 0; const kopan = [];
  for (const y of T0.yollar) if (y.kaldir) y.p = [];
  ham.forEach((_, i) => { if (sehir.yollar[i].kaldir) return; for (const e of [0, 1]) { const a = T0.yollar[i].p, b = sehir.yollar[i].p, k = e ? a.length - 2 : 0, l = e ? b.length - 2 : 0; if (n0(a[k], a[k + 1]) > 1) { bagli++; if (n1(b[l], b[l + 1]) < 2) kopan.push(`${i}${e ? 'son' : 'baş'} (${b[l]}, ${b[l + 1]})`); } } });
  console.log(`sokak kaydı ${sokaklar.length}, bağlı uç ${bagli}, kopan ${kopan.length}`, kopan.join(' ')); }
fs.writeFileSync(new URL('yol-son.json', K), JSON.stringify({ yollar: sehir.yollar.map((y, i) => ({ i, g: y.g, s: y.s, p: y.p })).filter((y) => y.p.length) }));
if (process.argv.includes('--yol')) process.exit(0);

// ---------------- binalar ----------------
const hash = (x, z, t = 0) => { const v = Math.sin(x * 12.9898 + z * 78.233 + t * 37.719) * 43758.5453; return v - Math.floor(v); };
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join(''), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const soluk = (c, k) => { const g = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; return hex(c.map((v) => (g + (v - g) * k) * 0.95 + 12)); }, ton = (h, k) => hex(rgb(h).map((v) => v * k));
const CEPHE = ['#dccfae', '#dad8d0', '#d9c9a4', '#cfc6b4', '#dcd2be', '#c6ad86', '#b0b0aa', '#cc9880', '#a3bfcc', '#b7c0a4', '#d6bd72', '#c99b92'], BRIKET = ['#9b968e', '#a8a39a', '#b0a898'], KERPIC = ['#b09c7c', '#a8926f', '#b8a585'];
const D = M.parcaDonusum({ merkez: [0, 0], aci: 0 }), P = { id: ad, not: 'dam köşeleri uydudan; kat gölge boyundan (±1); cephe rengi tahmin', durum: 'tamam', merkez: [0, 0], aci: 0, alan: [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...EL.SINIR.filter((_, i) => i % 2 === k % 2))), sinir: EL.SINIR, binalar: [] };
const yakin = sehir.yollar.filter((y) => y.s !== 'yaya' && y.p.some((v, i) => i % 2 === 0 && v > P.alan[0] - 60 && v < P.alan[2] + 60 && y.p[i + 1] > P.alan[1] - 60 && y.p[i + 1] < P.alan[3] + 60));
for (const y of yakin) { y.k = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < y.p.length; i += 2) y.k = [Math.min(y.k[0], y.p[i]), Math.min(y.k[1], y.p[i + 1]), Math.max(y.k[2], y.p[i]), Math.max(y.k[3], y.p[i + 1])]; }
const uzak = (y, x, z, en0 = 30) => { if (x < y.k[0] - en0 || x > y.k[2] + en0 || z < y.k[1] - en0 || z > y.k[3] + en0) return [Infinity, 0, 0]; let en = [Infinity]; for (let j = 2; j < y.p.length; j += 2) { const ax = y.p[j - 2], az = y.p[j - 1], dx = y.p[j] - ax, dz = y.p[j + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ex = ax + dx * t - x, ez = az + dz * t - z, d = Math.hypot(ex, ez); if (d < en[0]) en = [d, ex / (d || 1), ez / (d || 1)]; } return en; };
const agriCd = yakin.filter((y) => y.ty || y.ad === 'Ağrı Cd.'), carsida = (y, x, z) => !!y.ty || y.ad === 'Ağrı Cd.' || agriCd.some((a) => uzak(a, x, z, EL.CARSI)[0] < EL.CARSI);
const alanM2 = (p) => { let a = 0; for (let i = 0, n = p.length; i < n; i += 2) a += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1]; return Math.abs(a) / 2; };
let itilen = 0, enCok = 0, dukkanli = 0; const cok = [];
for (const b of ara('bina-son.json').binalar) {
  const p = b.p.map(r1), n = p.length / 2; let cu = 0, cv = 0; for (let i = 0; i < n; i++) { cu += p[i * 2] / n; cv += p[i * 2 + 1] / n; }
  const h1 = hash(cu, cv, 1), h2 = hash(cu, cv, 2), h3 = hash(cu, cv, 3), { kerpic, insaat, sagirsiz, ...ek } = b.ek ?? {}, kat = b.kat, A = b.a;
  const sivasiz = !kerpic && !ek.tur && kat <= 2 && h3 < 0.3, cephe = ek.cephe ? ek.cephe : kerpic ? KERPIC[Math.floor(h1 * 3)] : insaat ? '#a7a49c' : sivasiz ? BRIKET[Math.floor(h1 * 3)] : ek.tur === 'resmi' ? '#d9cfae' : soluk(rgb(CEPHE[Math.floor(h1 * CEPHE.length)]), 0.8);
  const T = { no: b.no, kat, cati: b.cati, catiRenk: soluk(b.r, 0.85), ...ek, cephe, zemin: ton(cephe, 0.88), parmaklik: false };
  if (T.tur !== 'depo') {
    T.tur ??= kat <= 2 && A < 260 ? 'mustakil' : 'apartman'; T.yarim = false; T.filiz = !kerpic && b.cati === 'duz' && kat < 4 && h3 < 0.4;
    if (T.tur === 'mustakil') { T.silme = false; T.balkon = false; T.cerceve = kerpic ? '#8a7558' : h2 < 0.6 ? '#efece6' : '#6b4a36'; }
    else if (T.tur === 'apartman') {
      T.balkon = kat >= 4 || (kat === 3 && h2 < 0.5); if (T.balkon) { T.bAralik = 2 + (h3 > 0.6 ? 1 : 0); T.korkuluk = h2 < 0.55 ? ton(cephe, 1.12) : h2 < 0.8 ? '#4a4c4f' : '#e6e3dc'; }
      T.silme = kat >= 3 && h3 > 0.35; if (T.silme) T.silmeRenk = h1 < 0.5 ? ton(cephe, 1.15) : ton(cephe, 0.78);
      if (!T.balkon) Object.assign(T, { pEn: 1.5, pBoy: 1.4, pAralik: 2.9 });
    } else T.balkon = false;
    const z = M.binaZemini(J, P, { p, kat, dukkan: true, zeminde: ek.zeminde }, D); let al = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; al += z[i * 2] * z[j * 2 + 1] - z[j * 2] * z[i * 2 + 1]; }
    const F = []; for (let i = 0, s = al > 0 ? 1 : -1; i < n; i++) { const j = (i + 1) % n, ax = z[i * 2], az = z[i * 2 + 1], bx = z[j * 2], bz = z[j * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 2.6) { F.push(null); continue; }
      const nx = (s * (bz - az)) / L, nz = (-s * (bx - ax)) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2; let en = null; for (const y of yakin) { const [d, ex, ez] = uzak(y, mx, mz), a = d - y.g / 2; if (a < 14 && ex * nx + ez * nz > 0.72 && (!en || a < en.d)) en = { d: a, y, mx, mz, L }; } F.push(en); }
    const dk = kat >= 2 && ek.dukkan !== false && T.tur !== 'resmi' && !insaat && !kerpic ? F.map((f, i) => (f && f.d < 9.5 && f.L > 3.4 && carsida(f.y, f.mx, f.mz) ? i : -1)).filter((i) => i >= 0) : [];
    if (dk.length) { Object.assign(T, { tur: 'apartman', dukkan: true, onYuz: dk, caddeTabela: 1, levha: -1, tabelaRenk: '#3a3b3d' }); if (kat < 3) T.dYuk = 3.7; dukkanli++; }
    if (kat >= 4 && n <= 6 && T.tur !== 'resmi' && !sagirsiz) { const sag = F.map((f, i) => { const j = (i + 1) % n; return !f && Math.hypot(p[j * 2] - p[i * 2], p[j * 2 + 1] - p[i * 2 + 1]) < 23 && hash(cu + i, cv, 7) < 0.42 ? i : -1; }).filter((i) => i >= 0).slice(0, 2); if (sag.length) { T.sagir = sag; T.sagirRenk = h2 < 0.5 ? '#a7a49c' : ton(cephe, 0.94); } }
  }
  // kaldırım: taban köşesi sokağın kaplamasına girmesin
  for (let tur = 0; tur < 16; tur++) { const z = M.binaZemini(J, P, { p, kat, dukkan: !!T.dukkan, zeminde: ek.zeminde }, D); let oldu = false;
    for (let i = 0; i < z.length && !oldu; i += 2) for (const y of yakin) { const pay = y.g / 2 + (y.ty ? 2.25 : y.g < 5 ? 0.35 : 0.9), [d, ex, ez] = uzak(y, z[i], z[i + 1], 12); if (d > pay - 0.05 || d < 0.05) continue;
      const q = pay - d, t = q > 2.4 ? q - 1.2 : 0; for (let k = 0; k < (t ? p.length : 0); k += 2) { p[k] = r1(p[k] - ex * t); p[k + 1] = r1(p[k + 1] - ez * t); } if (!t) { // az taşan köşe sokağa göre kesilir (bina yerinde kalır); çok taşan bina kayar
        p[i] = r1(p[i] - ex * q); p[i + 1] = r1(p[i + 1] - ez * q); }
      oldu = true; itilen++; if (q > 2.4) cok.push(`#${b.no} ${q.toFixed(1)}`); enCok = Math.max(enCok, q); break; }
    // köşeler dışarıda ama kenarın ortası sokağa giriyorsa (sokağın dirseği binaya bakıyor) kenarın iki ucu birlikte çekilir
    for (let i = 0, m = z.length; i < m && !oldu && tur < 12; i += 2) { const j = (i + 2) % m, L = Math.hypot(z[j] - z[i], z[j + 1] - z[i + 1]), b = { q: 0.3 };
      for (let s = 1; s < L; s++) for (const y of yakin) { const [d, ex, ez] = uzak(y, z[i] + ((z[j] - z[i]) * s) / L, z[i + 1] + ((z[j + 1] - z[i + 1]) * s) / L, 12), q = y.g / 2 + (y.ty ? 2.25 : y.g < 5 ? 0.35 : 0.9) - d; if (d >= 0.05 && q > b.q && q < 1.5) Object.assign(b, { q, ex, ez }); }
      if (b.ex === undefined) continue; for (const k of [i, j]) { p[k] = r1(p[k] - b.ex * b.q); p[k + 1] = r1(p[k + 1] - b.ez * b.q); } oldu = true; itilen++; }
    if (!oldu) break; }
  P.binalar.push({ p, ...T });
}
// ---------------- üst üste binen tabanlar: küçüğü merkezine doğru biraz daralır ----------------
const kutu = (p) => { const k = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { k[0] = Math.min(k[0], p[i]); k[1] = Math.min(k[1], p[i + 1]); k[2] = Math.max(k[2], p[i]); k[3] = Math.max(k[3], p[i + 1]); } return k; };
const ortak = (a, b) => { const k = kutu(a), l = kutu(b), x0 = Math.max(k[0], l[0]), x1 = Math.min(k[2], l[2]), z0 = Math.max(k[1], l[1]), z1 = Math.min(k[3], l[3]); if (x1 - x0 < 0.3 || z1 - z0 < 0.3) return 0; let n = 0; for (let x = x0 + 0.25; x < x1; x += 0.5) for (let z = z0 + 0.25; z < z1; z += 0.5) if (M.icindeMi(x, z, a) && M.icindeMi(x, z, b)) n++; return n * 0.25; };
const sabit = onceki.flatMap((m) => m.parcalar.flatMap((q) => { const E = M.parcaDonusum(q); return q.durum === 'taslak' ? [] : q.binalar.map((b, i) => ({ ad: `${q.id}-${i}`, z: M.binaZemini(m, q, b, E) })); })).filter((q) => { const k = kutu(q.z); return k[2] > P.alan[0] && k[0] < P.alan[2] && k[3] > P.alan[1] && k[1] < P.alan[3]; });
const zem = (b) => M.binaZemini(J, P, b, D), at = new Set(); let daralan = 0;
const daralt = (b, z) => { let i = 0; for (; i < 7 && ortak(zem(b), z) >= 2; i++) { let x = 0, y = 0; const n = b.p.length / 2; for (let k = 0; k < n; k++) { x += b.p[k * 2] / n; y += b.p[k * 2 + 1] / n; } b.p = b.p.map((v, k) => r1(k % 2 ? y + (v - y) * 0.95 : x + (v - x) * 0.95)); } if (i) daralan++; return ortak(zem(b), z); };
P.binalar.forEach((b, i) => { for (const s of sabit) { const o = ortak(zem(b), s.z); if (o < 2) continue; const m = alanM2(b.p); if (o > m * 0.3) { at.add(i); console.log(`#${b.no} bitmiş adadaki ${s.ad} ile çakışıyor (${o.toFixed(0)}/${m.toFixed(0)} m²): atıldı`); return; } daralt(b, s.z); } });
for (let i = 0; i < P.binalar.length; i++) for (let j = 0; j < i; j++) { if (at.has(i) || at.has(j)) continue; const a = P.binalar[i], b = P.binalar[j]; if (ortak(zem(a), zem(b)) < 2) continue; const k = alanM2(a.p) < alanM2(b.p) ? a : b, l = k === a ? b : a; const kal = daralt(k, zem(l)); if (kal >= 2) console.log(`#${a.no} × #${b.no} hâlâ ${kal.toFixed(0)} m² üst üste`); }
fs.writeFileSync(new URL('taban.json', K), JSON.stringify([...P.binalar.filter((_, i) => !at.has(i)).map((b) => ({ no: b.no, kat: b.kat, dam: b.p, p: zem(b) })), ...sabit.map((q) => ({ no: q.ad, kat: 0, p: q.z }))])); // mahalle-yol-bak.py gösterir
P.binalar = P.binalar.filter((_, i) => !at.has(i)).map(({ no, p, ...b }) => ({ p, ...b }));
// ---------------- zemin, ağaç, duvar ----------------
// SARI = 0: sarımsı toprak, sararmış ağaç sanılmasın (çıplak arazili mahalleler). CIPLAK: yamaç ve mezarlık içinde koyu gölge ağaç sayılmasın (KORU halkaları dışında); AGAC: elle konan ağaçlar
const ciplak = EL.CIPLAK ? EL.ZEMIN.filter(([t]) => t === 'yamac').map(([, p]) => p) : [], ciplakta = (x, z) => ciplak.some((p) => M.icindeMi(x, z, p)) && !(EL.KORU ?? []).some((p) => M.icindeMi(x, z, p));
const Y = ara('yesil.json'); if (ciplak.length) { Y.agac = Y.agac.filter((a) => !ciplakta(a[0], a[1])); Y.bahce = Y.bahce.filter((k) => !ciplakta((k[0] + k[2]) / 2, (k[1] + k[3]) / 2)); } P.zeminler = [...Y.bahce.map((k) => ({ t: 'bahce', k })), ...EL.ZEMIN.map(([t, p]) => ({ t, p }))];
P.agaclar = Y.agac.filter((a) => a[2] >= (EL.AGAC_ESIK ?? 0.78) && (EL.SARI !== 0 || a[3] <= 0.4)).map(([x, z, , sari]) => { const h = hash(x, z, 5), kavak = sari < 0.4 && hash(x, z, 6) < 0.22; return [x, z, kavak ? 0 : 1, r1(kavak ? 8 + h * 7 : 3.4 + h * 3.4)]; });
if (EL.OTO) { const oto = (x, z) => EL.OTO.some((p) => M.icindeMi(x, z, p)); P.agaclar = P.agaclar.filter((a) => oto(a[0], a[1])); P.zeminler = P.zeminler.filter((q) => !q.k || oto((q.k[0] + q.k[2]) / 2, (q.k[1] + q.k[3]) / 2)); } // OTO: ölçülen ağaç ve bahçe yalnız bu halkaların içinde geçerli (çıplak arazide gölge ağaç sanılıyor)
if (EL.MEZARLIK) P.mezarliklar = EL.MEZARLIK;
const mezarda = (p) => (EL.MEZARLIK ?? []).some((m) => m.duvar.some((d) => { for (let i = 2; i < d.length; i += 2) for (let k = 0; k < p.length; k += 2) { const dx = d[i] - d[i - 2], dz = d[i + 1] - d[i - 1], t = Math.max(0, Math.min(1, ((p[k] - d[i - 2]) * dx + (p[k + 1] - d[i - 1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(d[i - 2] + dx * t - p[k], d[i - 1] + dz * t - p[k + 1]) < 4) return true; } return false; })); // mezarlığın kendi duvarı var
P.duvarlar = (EL.DUVARSIZ ? [] : ara('duvar.json')).concat(EL.DUVAR ?? []).filter((p) => !mezarda(p)).flatMap((p) => { // yol ağzında kes: kaplamaya 0,35 m'den yakın duvar parçası çizilmez
  const cik = []; let son = null; const bitir = () => { if (son && son.length >= 4) { let L = 0; for (let i = 2; i < son.length; i += 2) L += Math.hypot(son[i] - son[i - 2], son[i + 1] - son[i - 1]); if (L >= 2) cik.push(son.map(r1)); } son = null; };
  for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.4)); let once = null;
    for (let k = i === 2 ? 0 : 1; k <= n; k++) { const x = p[i - 2] + (dx * k) / n, z = p[i - 1] + (dz * k) / n; if (yakin.some((y) => uzak(y, x, z, 8)[0] < y.g / 2 + 0.35)) { if (son && once) son.push(...once); bitir(); once = null; continue; } if (!son) son = [x, z]; else if (k === n) son.push(x, z); once = [x, z]; } }
  bitir(); return cik; });
if (EL.DUVAR_EV) { // çevresinde ev olmayan yerde duvar olmaz: 4 m'lik parçalara bölüp evden uzak olanı at
  const orta = P.binalar.map((b) => { const z = M.binaZemini(J, P, b, D); return [z, kutu(z)]; }), evli = (x, z) => orta.some(([p, k]) => { if (x < k[0] - EL.DUVAR_EV || x > k[2] + EL.DUVAR_EV || z < k[1] - EL.DUVAR_EV || z > k[3] + EL.DUVAR_EV) return false; for (let i = 0, n = p.length; i < n; i += 2) { const ax = p[i], az = p[i + 1], dx = p[(i + 2) % n] - ax, dz = p[(i + 3) % n] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < EL.DUVAR_EV) return true; } return false; });
  P.duvarlar = P.duvarlar.flatMap((p) => { const cik = []; let son = null; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], n = Math.max(1, Math.round(Math.hypot(dx, dz) / 4)); for (let k = 0; k < n; k++) { const a = [p[i - 2] + (dx * k) / n, p[i - 1] + (dz * k) / n].map(r1), b = [p[i - 2] + (dx * (k + 1)) / n, p[i - 1] + (dz * (k + 1)) / n].map(r1); if (!evli((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) { son = null; continue; } if (!son) cik.push((son = [...a])); son.push(...b); } }
    return cik.filter((q) => q.length > 4 || Math.hypot(q[2] - q[0], q[3] - q[1]) > 3); });
}
{ // duvara ya da kapıya yapışan ağaç bahçenin içine (sokaktan uzağa) alınır; yer yoksa atılır
  const T = P.binalar.map((b) => { const z = M.binaZemini(J, P, b, D); return [z, kutu(z)]; }), ic = (x, z) => T.some(([p, k]) => x > k[0] && x < k[2] && z > k[1] && z < k[3] && M.icindeMi(x, z, p));
  const duvarA = (x, z) => { let en = 9; for (const p of P.duvarlar) for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az; if (Math.min(ax, p[i]) > x + 3 || Math.max(ax, p[i]) < x - 3 || Math.min(az, p[i + 1]) > z + 3 || Math.max(az, p[i + 1]) < z - 3) continue; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); en = Math.min(en, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return en; };
  const yolda = (x, z) => yakin.some((y) => uzak(y, x, z, 8)[0] < y.g / 2 + 0.4); // komşu sokağa taşınmasın
  let cekilen = 0; const n0 = P.agaclar.length;
  P.agaclar = P.agaclar.filter((a) => { if (duvarA(a[0], a[1]) >= 1.6) return !yolda(a[0], a[1]); let en = [Infinity]; for (const y of yakin) { const u = uzak(y, a[0], a[1], 12); if (u[0] < en[0]) en = u; } if (en[0] === Infinity) return false;
    for (let s = 0.6; s <= 4.2; s += 0.6) { const x = r1(a[0] - en[1] * s), z = r1(a[1] - en[2] * s); if (duvarA(x, z) >= 1.6 && !ic(x, z) && !yolda(x, z)) { a[0] = x; a[1] = z; cekilen++; return true; } } return false; });
  console.log(`duvardan çekilen ağaç ${cekilen}, atılan ${n0 - P.agaclar.length}`);
}
P.agaclar.push(...(EL.AGAC ?? []));
J.parcalar.push(P);
const dosya = new URL(`mahalle/${ad}.json`, VERI), satir = (L) => '[\n' + L.map((q) => JSON.stringify(q)).join(',\n') + '\n]', { binalar, ...PB } = P;
fs.writeFileSync(dosya, `{"ad":${JSON.stringify(J.ad)},"not":${JSON.stringify(J.not)},"egiklik":${JSON.stringify(J.egiklik)},\n"sokaklar":${satir(sokaklar)},\n"parcalar":[${JSON.stringify(PB).slice(0, -1)},"binalar":${satir(binalar)}}]}\n`); JSON.parse(fs.readFileSync(dosya, 'utf8'));
console.log(`${binalar.length} bina, dükkânlı ${dukkanli}, itilen ${itilen} (en çok ${enCok.toFixed(1)} m; 2,4 m'den çok: ${cok.join(', ') || 'yok'}), daralan ${daralan}, ağaç ${P.agaclar.length}, bahçe ${Y.bahce.length}, duvar ${P.duvarlar.length}, dosya ${(fs.statSync(dosya).size / 1024).toFixed(0)} KB`);
