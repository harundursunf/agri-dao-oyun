// Bir ilçenin harita verisini üretir. node araclar/ilce-hazirla.mjs <ilçe> [--ham-zemin]
// Ayar: araclar/ilce/<ilçe>.mjs. Çıktı: ornek/veri/<ilçe>/ meta.json, yakin.bin (16 m), uzak.bin (200 m), *-ortu.bin, sehir.json, yerler.json
// (biçim ornek/hazirla.mjs'in çıktısıyla aynı). Ek alanlar: yol.ty = tek yön (köşe sırası gidiş yönü), dere.ad/yatak/su (nehir), sehir.alanlar.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import crypto from 'node:crypto';
import { KOK, ilceAc, yol, r1, demAc, ortuIzgara, kutuKes, yolKaydir } from './ilce-ortak.mjs'; import { zeminDuzelt } from './ilce-zemin.mjs'; import { isletmeAdlari } from './ilce-isletme.mjs'; import { duzle } from './ilce-duzle.mjs';
const kod = process.argv[2], { I, CIKTI, xz, latlon } = await ilceAc(kod), t0 = Date.now(), sure = (a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)} sn] ${a}`);
const Y = I.yakin, U = I.uzak, ic = (x, z, pay = 0) => x > Y.x0 + pay && x < Y.x1 - pay && z > Y.z0 + pay && z < Y.z1 - pay;
const izgara = (a) => { const nx = Math.round((a.x1 - a.x0) / a.adim) + 1, nz = Math.round((a.z1 - a.z0) / a.adim) + 1; return { x0: a.x0, z0: a.z0, dx: (a.x1 - a.x0) / (nx - 1), dz: (a.z1 - a.z0) / (nz - 1), nx, nz }; };

// ---- yükselti ----
const [la1] = latlon(0, U.z0 - 300), [la0] = latlon(0, U.z1 + 300), [, lo0] = latlon(U.x0 - 300, 0), [, lo1] = latlon(U.x1 + 300, 0), yuk = await demAc(I.dem, [la0, la1, lo0, lo1]);
const doldur = (b) => { const h = new Float32Array(b.nx * b.nz); let e = 0; for (let j = 0; j < b.nz; j++) for (let i = 0; i < b.nx; i++) { const v = yuk(...latlon(b.x0 + i * b.dx, b.z0 + j * b.dz)); h[j * b.nx + i] = v === v ? v : (e++, 1600); } if (e) console.log(`UYARI: ${e} noktada yükselti yok`); return h; };
const yb = izgara(Y), ub = izgara(U), ham = doldur(yb), uzak = doldur(ub), aralik = (h) => { let a = 1e9, b = -1e9; for (const v of h) { if (v < a) a = v; if (v > b) b = v; } return `${a.toFixed(0)}–${b.toFixed(0)} m`; };
sure(`yükselti: ince ${yb.nx}×${yb.nz} (${aralik(ham)}), kaba ${ub.nx}×${ub.nz} (${aralik(uzak)})`);
const [yOrtu, uOrtu] = await Promise.all([ortuIzgara(I.ortu, yb, latlon, true), ortuIzgara(I.ortu, ub, latlon, false)]);

// ---- OSM: yollar ----
const osm = JSON.parse(fs.readFileSync(yol(I.osm), 'utf8')).elements, cizgi = (g) => g.map((n) => xz(n.lat, n.lon).map(r1));
//                 sınıf, iki yönlü genişlik, tek yönlü genişlik
const SINIF = { trunk: ['ana', 11, 8.5], primary: ['ana', 10, 8], secondary: ['ana', 9, 8], tertiary: ['ara', 7.5, 6.5], trunk_link: ['ana', 7, 5.5], primary_link: ['ana', 7, 5.5], secondary_link: ['ana', 6, 5.5], tertiary_link: ['ara', 6, 5.5],
  unclassified: ['sokak', 6, 5.5], residential: ['sokak', 6, 5.5], living_street: ['sokak', 5, 5], pedestrian: ['yaya', 8, 8], service: ['servis', 4, 4], track: ['toprak', 3.5, 3.5] };
const TOPRAK = new Set(['unpaved', 'gravel', 'dirt', 'ground', 'earth', 'compacted', 'fine_gravel', 'sand']), TAS = new Set(['sett', 'cobblestone', 'paving_stones']);
let hat = []; const kay = yolKaydir(I, osm, xz);
for (const e of osm) { const t = e.tags ?? {}, S = SINIF[t.highway]; if (e.type !== 'way' || !S || !e.geometry || t.area === 'yes') continue;
  const ters = t.oneway === '-1', tek = ters || t.oneway === 'yes' || t.junction === 'roundabout', n = /^(trunk|primary)$/.test(t.highway) ? cizgi(e.geometry) : kay(cizgi(e.geometry)); if (ters) n.reverse();
  hat.push({ id: e.id, s: TOPRAK.has(t.surface) ? 'toprak' : TAS.has(t.surface) ? 'tas' : S[0], g: tek ? S[2] : S[1], ty: tek ? 1 : 0, k: t.bridge && t.bridge !== 'no' && !I.kopruYok?.includes(e.id) ? 1 : 0, tunel: t.tunnel && t.tunnel !== 'no' ? 1 : 0, ad: t.name ?? '', n }); }

// ---- cadde adları (ayar: cadde): çizgisi boyunca giden köşe dizisi ayrılır, adı ve varsa sınıfı/genişliği değişir ----
{ const uzk = (x, z, p) => { let d = 1e9, yx = 0, yz = 0; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, L = dx * dx + dz * dz, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / L)), m = Math.hypot(ax + dx * t - x, az + dz * t - z); if (m < d) { d = m; const l = Math.sqrt(L); yx = dx / l; yz = dz / l; } } return [d, yx, yz]; };
  for (const C of I.cadde ?? []) { let km = 0; hat = hat.flatMap((y) => { if (y.k && y.s === 'yaya') return [y]; const o = []; let k = [y.n[0]], onceki = null; const bit = (v) => { if (k.length > 1) o.push(v ? { ...y, ad: C.ad, ...(C.s ? { s: C.s } : {}), ...(C.g ? { g: C.g } : {}), n: k } : { ...y, n: k }); k = [k.at(-1)]; };
      for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az) || 1, [d, ux, uz] = uzk((ax + bx) / 2, (az + bz) / 2, C.p), v = d < C.tol && Math.abs((bx - ax) * ux + (bz - az) * uz) / L > 0.85; if (onceki !== null && v !== onceki) bit(onceki); if (v) km += L / 1000; onceki = v; k.push(y.n[i]); }
      bit(onceki); return o; }); console.log(`cadde: ${C.ad} ${km.toFixed(2)} km (yol çizgisi toplamı)`); } }

// ---- nehirler: aynı adlı parçalar uç uca eklenir; su yüzü kaynaktan ağıza hiç yükselmez ----
const nehirler = []; let zemin = null;
const icinde = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const HK = 48, kova = (liste) => { const m = new Map(); liste.forEach((b, k) => { let a0 = 1e9, a1 = -1e9, c0 = 1e9, c1 = -1e9; for (let i = 0; i < b.p.length; i += 2) { a0 = Math.min(a0, b.p[i]); a1 = Math.max(a1, b.p[i]); c0 = Math.min(c0, b.p[i + 1]); c1 = Math.max(c1, b.p[i + 1]); } for (let a = Math.floor(a0 / HK); a <= Math.floor(a1 / HK); a++) for (let c = Math.floor(c0 / HK); c <= Math.floor(c1 / HK); c++) { const q = a + ',' + c; (m.get(q) ?? m.set(q, []).get(q)).push(k); } }); return (x, z) => m.get(Math.floor(x / HK) + ',' + Math.floor(z / HK)) ?? []; };
const msHam = I.msBina.flatMap((f) => zlib.gunzipSync(fs.readFileSync(yol(f))).toString('utf8').split('\n')).flatMap((s) => { const m = /\[\[\[(-?[\d.]+), ?(-?[\d.]+)\]/.exec(s); return m && ic(...xz(+m[2], +m[1]), 20) ? [{ p: JSON.parse(s).geometry.coordinates[0].slice(0, -1).flatMap(([lo, la]) => xz(la, lo).map(r1)) }] : []; });
// nehir yatağının giremeyeceği yerler: köprü olmayan yolun kenarı ve bina tabanı (12 m'lik kovada nokta + yarıçap)
const engel = new Map(), engelKoy = (x, z, r) => { const k = Math.floor(x / 12) + ',' + Math.floor(z / 12); (engel.get(k) ?? engel.set(k, []).get(k)).push([x, z, r]); };
const orn = (b, h, x, z) => { const fx = Math.min(b.nx - 1.000001, Math.max(0, (x - b.x0) / b.dx)), fz = Math.min(b.nz - 1.000001, Math.max(0, (z - b.z0) / b.dz)), i = Math.floor(fx), j = Math.floor(fz), t = fx - i, u = fz - j, k = j * b.nx + i; return (h[k] * (1 - t) + h[k + 1] * t) * (1 - u) + (h[k + b.nx] * (1 - t) + h[k + b.nx + 1] * t) * u; };
const engelVar = (x, z) => { const a = Math.floor(x / 12), c = Math.floor(z / 12); for (let i = a - 1; i <= a + 1; i++) for (let j = c - 1; j <= c + 1; j++) for (const [X, Z, r] of engel.get(i + ',' + j) ?? []) if (Math.hypot(X - x, Z - z) < r) return true; return false; };
const sik = (n, a) => { const o = [n[0]]; for (let i = 1; i < n.length; i++) { const [x, z] = n[i - 1], [X, Z] = n[i], L = Math.hypot(X - x, Z - z), k = Math.max(1, Math.ceil(L / a)); for (let q = 1; q <= k; q++) o.push([x + ((X - x) * q) / k, z + ((Z - z) * q) / k]); } return o; };
for (const y of hat) if (!y.k && y.s !== 'toprak') for (const [x, z] of sik(y.n, 5)) engelKoy(x, z, y.g / 2 + 5);
for (const { p } of msHam) for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) for (const [x, z] of sik([[p[j], p[j + 1]], [p[i], p[i + 1]]], 5)) engelKoy(x, z, 5);
for (const N of I.nehir ?? []) {
  const P = osm.filter((e) => e.type === 'way' && e.tags?.waterway === 'river' && e.tags.name === N.ad && e.geometry).map((e) => cizgi(e.geometry)); let deg = true;
  while (deg) { deg = false; dis: for (let a = 0; a < P.length; a++) for (let b = 0; b < P.length; b++) if (a !== b && P[a].at(-1).join() === P[b][0].join()) { P[a] = [...P[a], ...P[b].slice(1)]; P.splice(b, 1); deg = true; break dis; } }
  for (const n of P) { const s = sik(n, 8).filter(([x, z]) => ic(x, z, -40)); if (s.length < 5) continue;
    const dik = s.map((_, i) => { const a = s[Math.max(0, i - 2)], b = s[Math.min(s.length - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
    // yatağın iki yandaki yarı genişliği: yola ve eve gelince durur; komşularla yumuşatılır
    const yan = [1, -1].map((yon) => { let v = s.map(([x, z], i) => { let d = N.su / 2 + 2; while (d < N.yatak / 2 && !engelVar(x + dik[i][0] * d * yon, z + dik[i][1] * d * yon)) d += 2; return Math.min(d, N.yatak / 2); }); v = v.map((_, i) => Math.min(...v.slice(Math.max(0, i - 2), i + 3))); return v.map((_, i) => { const q = v.slice(Math.max(0, i - 3), i + 4); return q.reduce((a, c) => a + c, 0) / q.length; }); });
    let w = s.map(([x, z], i) => { const [nx, nz] = dik[i]; let en = 1e9; for (let d = -N.yatak / 2; d <= N.yatak / 2; d += N.yatak / 8) en = Math.min(en, orn(yb, ham, x + nx * d, z + nz * d)); return en - (N.derin ?? 0); });
    // döküldüğü nehrin düzeyi: ağzı ondan alçak olamaz
    let agiz = -1e9; for (const M of nehirler) M.s.forEach(([x, z], i) => { if (Math.hypot(x - s.at(-1)[0], z - s.at(-1)[1]) < M.yatak) agiz = Math.max(agiz, M.w[i]); });
    const B = []; for (const v of w) { B.push([v, 1]); while (B.length > 1 && B.at(-2)[0] < B.at(-1)[0]) { const [q, m] = B.pop(), c = B.at(-1); c[0] = (c[0] * c[1] + q * m) / (c[1] + m); c[1] += m; } } // en yakın inen dizi
    w = B.flatMap(([v, m]) => Array(m).fill(Math.max(v, agiz))); const R = 18; w = w.map((_, i) => { let t = 0, c = 0; for (let q = Math.max(0, i - R); q <= Math.min(w.length - 1, i + R); q++) { t += w[q]; c++; } return t / c; });
    nehirler.push({ ...N, s, w, dik, yan }); }
}
// nehir uzaklığı: kova içinde en yakın örnek → [uzaklık − yatak/2, uzaklık − su/2, su düzeyi]
const NK = 64, nk = new Map(); nehirler.forEach((N, a) => N.s.forEach(([x, z], i) => { const k = Math.floor(x / NK) + ',' + Math.floor(z / NK); (nk.get(k) ?? nk.set(k, []).get(k)).push([a, i]); }));
const nehirde = (x, z) => { // [yatak kenarına, su kenarına uzaklık (içeride eksi), su düzeyi]
  let en = null, d0 = 1e9; const a = Math.floor(x / NK), b = Math.floor(z / NK); for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const [q, k] of nk.get(i + ',' + j) ?? []) { const N = nehirler[q], ex = x - N.s[k][0], ez = z - N.s[k][1], d = Math.hypot(ex, ez), y = d - N.yan[ex * N.dik[k][0] + ez * N.dik[k][1] >= 0 ? 0 : 1][k]; if (y < d0) { d0 = y; en = [y, d - N.su / 2, N.w[k]]; } } return en; };
sure(`nehir: ${nehirler.map((N) => `${N.ad} ${(N.s.length * 8 / 1000).toFixed(1)} km, su ${N.w[0].toFixed(1)}→${N.w.at(-1).toFixed(1)} m`).join(' · ')}`);

// ---- köprü ucu yatağın dışında olmalı (köprü düz çizilir, uçları zeminde): eksikse bağlı yoldan ekle ----
{ const uc = new Map(), an = (p) => p.join(), KAY = 14; for (const y of hat) for (const p of [y.n[0], y.n.at(-1)]) (uc.get(an(p)) ?? uc.set(an(p), []).get(an(p))).push(y); let uzayan = 0, kalan = [];
  for (const y of hat) if (y.k) for (const son of [0, 1]) {
    for (let tur = 0; tur < 4; tur++) { const p = son ? y.n.at(-1) : y.n[0], v = nehirde(...p); if (!v || v[0] > KAY) break;
      const o = son ? y.n.at(-2) : y.n[1], ux = p[0] - o[0], uz = p[1] - o[1], ul = Math.hypot(ux, uz) || 1; let en = null, enC = 0.6;
      for (const q of uc.get(an(p)) ?? []) if (q !== y && !q.k && q.n.length > 1) { const r = an(q.n[0]) === an(p) ? q.n[1] : q.n.at(-2), c = ((r[0] - p[0]) * ux + (r[1] - p[1]) * uz) / (ul * (Math.hypot(r[0] - p[0], r[1] - p[1]) || 1)); if (c > enC) { enC = c; en = q; } }
      if (!en) break; const bas = an(en.n[0]) === an(p), L = bas ? en.n.slice() : en.n.slice().reverse(); let i = 1, kes = null;
      for (; i < L.length; i++) { const s = sik([L[i - 1], L[i]], 4); let bul = null; for (const m of s.slice(1)) { const w = nehirde(...m); if (!w || w[0] > KAY) { bul = m.map(r1); break; } } if (bul) { kes = bul; break; } }
      const ek = kes ? [...L.slice(1, i), kes] : L.slice(1), kal = kes ? [kes, ...L.slice(i)] : [];
      if (son) y.n.push(...ek); else y.n.unshift(...ek.slice().reverse()); uzayan++;
      const w = uc.get(an(p)); w.splice(w.indexOf(en), 1); en.n = bas ? kal : kal.slice().reverse(); const yp = an(son ? y.n.at(-1) : y.n[0]); (uc.get(yp) ?? uc.set(yp, []).get(yp)).push(en, y); if (!en.n.length || en.n.length < 2) en.n = []; }
    const p = son ? y.n.at(-1) : y.n[0], v = nehirde(...p); if (v && v[0] < 4) kalan.push(y.id); }
  hat = hat.filter((y) => y.n.length > 1); console.log(`köprü: ${hat.filter((y) => y.k).length}, uzatılan uç ${uzayan}, yatakta kalan ${kalan.length} ${kalan.join(' ')}`); }

const yollar = [], dereler = [], kirp = (n, pay) => kutuKes(n, Y, pay).ic; // kesim noktası köy yollarınınkiyle aynıdır (ilce-koy.mjs): ağ kutu kenarında kopmaz
for (const y of hat) for (const p of kirp(y.n, 30)) { const q = { s: y.s, g: y.g, k: y.k, p: p.flat(), ad: y.ad }; if (y.ty) q.ty = 1; if (y.tunel) q.tunel = 1; yollar.push(q); }
for (const N of nehirler) for (const p of kirp(N.s.filter((_, i) => i % 2 === 0 || i === N.s.length - 1).map((q) => q.map(r1)), 30)) dereler.push({ g: N.su, p: p.flat(), ad: N.ad, yatak: N.yatak, nehir: 1 });
const nAd = new Set((I.nehir ?? []).map((n) => n.ad));
for (const e of osm) { const t = e.tags ?? {}; if (e.type !== 'way' || !e.geometry || !/^(river|stream|canal|ditch)$/.test(t.waterway ?? '') || nAd.has(t.name)) continue;
  for (const p of kirp(cizgi(e.geometry), 30)) { if (t.waterway === 'river' && p.every((q) => (nehirde(...q)?.[0] ?? 1) < 6)) continue; dereler.push({ g: t.waterway === 'river' ? 6 : t.waterway === 'canal' ? 3 : t.waterway === 'ditch' ? 1.5 : 2.5, p: p.flat(), ad: t.name ?? '' }); } }

// ---- binalar: OSM + (onda olmayan) Microsoft tabanları; yolun ortasına ya da nehre düşen Microsoft tabanı atılır ----
let binalar = [];
for (const e of osm) { const t = e.tags ?? {}; if (e.type !== 'way' || !t.building || t.building === 'no' || !(e.geometry?.length > 3)) continue; const n = cizgi(e.geometry).slice(0, -1); if (!n.every((q) => ic(...q, 5))) continue;
  binalar.push({ id: 'o' + e.id, p: n.flat(), kat: Math.round(Number(t['building:levels'])) || 0, tarihi: t.historic || t.building === 'mosque' || t.amenity === 'place_of_worship' ? 1 : 0, osm: 1 }); }
// uyduda dam, tabanından yana kaymış görünür (egiklik); hazır tabanlar dam çizgisidir: ortalama kayma kadar geri alınır. Ham hâli mahalle çizimi için saklanır (ilce-kanca.mjs)
const kaydir = (p, [dx, dz] = [0, 0]) => p.map((v, i) => r1(v + (i % 2 ? dz : dx))), hamBina = binalar.map((b) => ({ ...b })), TK = I.tabanKay ?? {};
for (const b of binalar) b.p = kaydir(b.p, TK.osm);
const nOsm = binalar.length, ok = kova(binalar), ms = [], kimlik = new Set();
for (const { p: p0 } of msHam) { const p = kaydir(p0, TK.ms); hamBina.push({ id: 'm' + hamBina.length, p: p0, kat: 0, tarihi: 0, osm: 0 }); let cx = 0, cz = 0; for (let i = 0; i < p.length; i += 2) { cx += (p[i] * 2) / p.length; cz += (p[i + 1] * 2) / p.length; }
  if (ok(cx, cz).some((k) => icinde(cx, cz, binalar[k].p)) || (nehirde(cx, cz)?.[1] ?? 1) < 0) continue; let id = 'm' + Math.round(cx) + '_' + Math.round(cz); while (kimlik.has(id)) id += 'b'; kimlik.add(id); ms.push({ id, p, kat: 0, tarihi: 0, osm: 0 }); }
{ const mk = kova(ms), at = new Set(); for (const y of yollar) { if (y.s === 'toprak' || y.tunel) continue; for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], L = Math.hypot(y.p[i] - ax, y.p[i + 1] - az) || 1, tx = (y.p[i] - ax) / L, tz = (y.p[i + 1] - az) / L; for (let s = 0; s <= L; s += 2) for (const o of [0, y.g * 0.3, -y.g * 0.3]) { const x = ax + tx * s - tz * o, z = az + tz * s + tx * o; for (const k of mk(x, z)) if (!at.has(k) && icinde(x, z, ms[k].p)) at.add(k); } } }
  binalar.push(...ms.filter((_, k) => !at.has(k))); fs.writeFileSync(path.join(KOK, 'ciktilar/onbellek', kod, 'bina-ham.json'), JSON.stringify(hamBina)); sure(`yol ${yollar.length}, bina ${binalar.length} (OSM ${nOsm}, Microsoft ${ms.length - at.size}; yola taşan ${at.size} taban atıldı)`); }

// ---- zemin: dam kabarıkları alınır, sonra nehir yatağı oyulur (çözüm önbelleklenir: girdisi değişmedikçe yeniden hesaplanmaz) ----
{ const oz = crypto.createHash('sha1').update(Buffer.from(ham.buffer)).update(JSON.stringify(binalar.map((b) => b.p))).update(fs.readFileSync(path.join(import.meta.dirname, 'ilce-zemin.mjs'))).digest('hex').slice(0, 16), f = path.join(KOK, 'ciktilar/onbellek', kod, `zemin-${oz}.bin`);
  if (process.argv.includes('--ham-zemin')) zemin = ham.slice(); else if (fs.existsSync(f)) { const b = fs.readFileSync(f); zemin = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); } else { zemin = await zeminDuzelt(ham, yb, binalar); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(zemin.buffer)); }
  // yol koridoru: asfalt yolun geçtiği hücreler yalnız birbirleriyle ortalanır (ana yolda ±40 m, sokakta ±20 m): boyuna eğim düzgünleşir,
  // yükselti verisindeki köprü, ağaç ve kamyon kabarıkları söner; koridorun dışı değişmez
  const kor = new Float32Array(yb.nx * yb.nz), sig = new Uint8Array(yb.nx * yb.nz); for (const y of yollar) if (!y.tunel && y.s !== 'toprak') { const P = []; for (let i = 0; i < y.p.length; i += 2) P.push([y.p[i], y.p[i + 1]]); const R = y.g / 2 + 14, an = y.s === 'ana' || y.s === 'ara' ? 2 : 1;
    for (const [x, z] of sik(P, 6)) { const ci = (x - yb.x0) / yb.dx, cj = (z - yb.z0) / yb.dz; for (let j = Math.max(0, Math.floor(cj - 2)); j <= Math.min(yb.nz - 1, cj + 2); j++) for (let i = Math.max(0, Math.floor(ci - 2)); i <= Math.min(yb.nx - 1, ci + 2); i++) { const u = 1 - Math.max(0, Math.hypot((i - ci) * yb.dx, (j - cj) * yb.dz) - y.g / 2 - 5) / (R - y.g / 2 - 5), k = j * yb.nx + i; if (u > 0) { kor[k] = Math.max(kor[k], Math.min(1, u)); sig[k] = Math.max(sig[k], an); } } } }
  { const once = zemin.slice(); for (let j = 0; j < yb.nz; j++) for (let i = 0; i < yb.nx; i++) { const k = j * yb.nx + i; if (!kor[k]) continue; const sg = sig[k] === 2 ? 2.5 : 1.25, r = sig[k] === 2 ? 6 : 3; let t = 0, c = 0;
      for (let a = -r; a <= r; a++) for (let q = -r; q <= r; q++) { const u = i + q, v = j + a, U = i - q, V = j - a; if (u < 0 || v < 0 || U < 0 || V < 0 || u >= yb.nx || v >= yb.nz || U >= yb.nx || V >= yb.nz) continue; const m = v * yb.nx + u, w = Math.min(kor[m], kor[V * yb.nx + U]) * Math.exp(-(a * a + q * q) / (2 * sg * sg)); /* simetrik ağırlık: düz yokuş bozulmaz */ t += w * once[m]; c += w; }
      if (c > 0) zemin[k] += (t / c - once[k]) * kor[k]; } }
  let oyulan = 0; for (let j = 0; j < yb.nz; j++) for (let i = 0; i < yb.nx; i++) { const v = nehirde(yb.x0 + i * yb.dx, yb.z0 + j * yb.dz); if (!v || v[0] > 28) continue; const k = j * yb.nx + i, [dY, dS, w] = v; oyulan++;
    // su altı düz (şerit zeminin 0,3 m üstünde çizilir) → çakıl → kıyı en az 1,2 m yüksek
    if (dS < 9) zemin[k] = w - 0.3; else if (dY < 0) zemin[k] = w + 0.35; else { const t = dY / 28, s = t * t * (3 - 2 * t), kiyi = Math.max(zemin[k], w + 1.2); zemin[k] = (w + 0.35) * (1 - Math.min(1, s * 2)) + kiyi * Math.min(1, s * 2); } }
  sure(`zemin hazır, nehir çevresinde ${oyulan} hücre`); }

// ---- alanlar ve yerler ----
const alanlar = [], yerler = [], ALAN = { leisure: ['park', 'stadium', 'pitch', 'track', 'playground'], landuse: ['cemetery', 'forest', 'military', 'industrial'], natural: ['water', 'wood'], aeroway: ['runway', 'taxiway', 'apron', 'terminal'] };
for (const e of osm) { const t = e.tags ?? {};
  for (const a in ALAN) if (ALAN[a].includes(t[a]) && e.type === 'way' && e.geometry) { const n = cizgi(e.geometry); if (n.some((q) => ic(...q, 30))) alanlar.push({ tur: t[a], ad: t.name ?? '', ...(Number(t.width) ? { g: Number(t.width) } : {}), p: n.flat() }); }
  const tur = t.historic ? 'tarihi:' + t.historic : t.tourism ? 'turizm:' + t.tourism : t.amenity && /^(cafe|restaurant|place_of_worship|school|hospital|clinic|townhall|bus_station|fuel|parking|pharmacy|post_office|police|courthouse|bank|marketplace|university|taxi|library|community_centre)$/.test(t.amenity) ? 'hizmet:' + t.amenity : t.leisure ? 'bos:' + t.leisure : t.office === 'government' ? 'hizmet:resmi' : t.natural === 'peak' ? 'doga:tepe' : t.shop ? 'dukkan:' + t.shop : t.place && /^(suburb|neighbourhood|village)$/.test(t.place) ? 'yer:' + t.place : null; if (!tur) continue;
  const la = e.lat ?? (e.bounds ? (e.bounds.minlat + e.bounds.maxlat) / 2 : null), lo = e.lon ?? (e.bounds ? (e.bounds.minlon + e.bounds.maxlon) / 2 : null); if (la == null) continue; const [x, z] = xz(la, lo).map(r1); if (!ic(x, z, 10)) continue;
  const y = { id: e.type[0] + e.id, tur, ad: t.name ?? '', x, z }; if (Number(t.ele)) y.yukseklik = Number(t.ele); if (t.wikidata) y.wikidata = t.wikidata; if (e.type === 'way' && e.geometry?.length > 3) y.halka = cizgi(e.geometry).slice(0, -1).flat(); yerler.push(y); }

// ---- yaz ----
fs.mkdirSync(CIKTI, { recursive: true }); const yaz = (f, v) => fs.writeFileSync(path.join(CIKTI, f), v); if (I.carsi) yaz('bolgeler.json', JSON.stringify({ carsi: I.carsi }));
for (const [f, v] of [['yakin.bin', Buffer.from(zemin.buffer)], ['yakin-ortu.bin', yOrtu]]) fs.writeFileSync(path.join(KOK, 'ciktilar/onbellek', kod, 'duz-oncesi-' + f), v); await duzle(kod, zemin, yOrtu, yb); // elle verilen düz alanlar
yaz('yakin.bin', Buffer.from(zemin.buffer)); yaz('uzak.bin', Buffer.from(uzak.buffer)); yaz('yakin-ortu.bin', yOrtu); yaz('uzak-ortu.bin', uOrtu); for (const y of yerler) if (I.yerDuzelt?.[y.id]) [y.x, y.z] = I.yerDuzelt[y.id]; isletmeAdlari(yerler, yollar); yaz('yerler.json', JSON.stringify(yerler));
// ayar: binaDuzelt { kimlik: null (uyduda yok ya da altı açık sundurma: çizilmez) | [x, z, …] (düzeltilmiş taban) }. Arazi çözümünden sonra uygulanır: zemin değişmez
const BD = I.binaDuzelt ?? {}, sonBina = binalar.filter((b) => BD[b.id] !== null).map((b) => (BD[b.id] ? { ...b, p: BD[b.id] } : b)); for (const k in BD) if (!binalar.some((b) => b.id === k)) console.log('UYARI: binaDuzelt, böyle bina yok:', k);
yaz('sehir.json', JSON.stringify({ yollar, dereler, binalar: sonBina, saray: null, alanlar }));
yaz('meta.json', JSON.stringify({ ilce: kod, ad: I.ad, lat0: I.lat0, lon0: I.lon0, mlat: I.mlat, mlon: I.mlon, yakin: yb, uzak: ub, ekler: {}, baslangic: I.baslangic, hedef: { x: I.baslangic.x, z: I.baslangic.z },
  atif: 'Harita © OpenStreetMap katkıda bulunanları (ODbL) · Bina tabanları: Microsoft (ODbL) · Yükselti: Copernicus GLO-30 ve GLO-90 © DLR e.V. 2010–2014, © Airbus Defence and Space GmbH 2014–2018, AB ve ESA tarafından Copernicus kapsamında sağlandı · Arazi örtüsü: ESA WorldCover 2021 (CC BY 4.0)' }, null, 1));
sure(`yazıldı: ${path.relative(KOK, CIKTI)} · dere ${dereler.length}, alan ${alanlar.length}, yer ${yerler.length} · ${fs.readdirSync(CIKTI).map((f) => `${f} ${(fs.statSync(path.join(CIKTI, f)).size / 1048576).toFixed(2)}`).join(', ')} MB`);
