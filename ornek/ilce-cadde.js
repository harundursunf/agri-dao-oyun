// İlçelerin refüjlü bulvarı (veri/<ilçe>/cadde.json; araclar/ilce-cadde-yaz.mjs üretir): Ağrı Merkez'de Hanibaba Bulvarı.
// Refüjün ortası, eni, açıklıkları ve ağaç aralığı uydudan; direk, afiş ve kemerli üst geçidin biçimi kullanıcının hava videosundan (yalnız bakıldı).
// Tahmin: direklerin tek tek yeri (aralık ~30 m), kaldırım eni, üst geçidin yüksekliği. Afişlerde yazı ve marka yok.
//   caddeVeri(sehir, C): mahalle verisinden sonra, dunyaKur'dan önce. Haritadaki iki kolu gerçek yerine taşır (kola bağlanan sokakların ortak
//     köşesi de taşınır, ağ kopmaz), kollara cadde adı verir (sokak.js: kaldırım yalnız dış yanda), refüj ağaçlarını mahalleAgac'a ekler,
//     refüjün kesildiği yerleri asfaltla doldurur (sehir.yolDolgu).
//     bol: haritada 'ana' sınıfında olmayan ya da eksenin dışına taşan yol; eksen boyunca giden kısmı ayrılıp alınır (Taşlıçay). tek: haritada tek çizgi (iki yönlü),
//     çizgi refüjün altına oturur, eni iki kol + refüj olur. orta: { ara, yuk, parmaklik }: beton refüj, çift kollu direkler ortada (yoksa direkler kaldırımda, afişli).
//     yeni: { … }: yenilenen ilçede (ilce.js YENI) üstüne yazılan alanlar. cit: { yuk, s0 }: refüjün ortasında kesilmiş çit (Hanibaba'nın doğusu: kullanıcının araç videosu m13); ortaDirek: { ara, yuk }:
//     otlu refüjde de çift kollu direk ortada (m05, m13); siraAgac: [en kısa, en uzun, taç eni]: hepsi aynı tür, gövdesi açık sokak ağacı.
//     yalnizYeni: cadde yalnız yenilenen ilçede refüjlüdür. kesmez: yandan bağlanan sokak refüjü kesmez, açıklıklar yalnız bosluk'takiler. cit.pay: çitin bordürden içeride kalan payı (m).
//   caddeKur(zemin, { mobil }): refüj, direkler, afişler, üst geçit; ~560 m'lik parçalar (parça başına 2 çizim: gövde + lamba başları).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { inceEngelEkle } from './ince-engel.js';
import { YENI } from './ilce.js';
import { cizilendeYuru, katiEkle } from './taslicay-yuru.js';

const r2 = (v) => Math.round(v * 100) / 100;
let CADDELER = [];

// ---- eksen: [x, z, …] çizgisinde yer ve izdüşüm ----
function eksenKur(E) {
  const L = [0]; for (let i = 2; i < E.length; i += 2) L.push(L.at(-1) + Math.hypot(E[i] - E[i - 2], E[i + 1] - E[i - 1]));
  const n = L.length, boy = L[n - 1], yonler = [];
  for (let i = 0; i < n; i++) { const a = Math.max(0, i - 1) * 2, b = Math.min(n - 1, i + 1) * 2, tx = E[b] - E[a], tz = E[b + 1] - E[a + 1], l = Math.hypot(tx, tz) || 1; yonler.push([tx / l, tz / l]); }
  // s: eksen boyunca, d: eksenin sağına metre → { x, z, tx, tz }
  const yer = (s, d = 0) => { let i = 1; while (i < n - 1 && L[i] < s) i++; const t = (s - L[i - 1]) / (L[i] - L[i - 1]); const [ax, az] = yonler[i - 1], [bx, bz] = yonler[i], u = Math.max(0, Math.min(1, t)); let tx = ax + (bx - ax) * u, tz = az + (bz - az) * u; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l; return { x: E[i * 2 - 2] + (E[i * 2] - E[i * 2 - 2]) * t - tz * d, z: E[i * 2 - 1] + (E[i * 2 + 1] - E[i * 2 - 1]) * t + tx * d, tx, tz, s }; };
  const izdusum = (x, z) => { let en = { u: Infinity }, sinir = Infinity; for (let i = 1; i < n; i++) { const ax = E[i * 2 - 2], az = E[i * 2 - 1], dx = E[i * 2] - ax, dz = E[i * 2 + 1] - az, m = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / m)), X = x - ax - dx * t, Z = z - az - dz * t; if (X * X + Z * Z > sinir) continue; const u = Math.hypot(X, Z); if (u < en.u) sinir = u * u * 1.000001, en = { u, s: L[i - 1] + (L[i] - L[i - 1]) * t, d: (X * -dz + Z * dx) / Math.sqrt(m), tx: dx / Math.sqrt(m), tz: dz / Math.sqrt(m) }; } return en; };
  return { E, L, boy, yer, izdusum };
}
const icindeMi = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) ic = !ic; return ic; };
const rast = (i, t = 0) => { const v = Math.sin(i * 127.1 + t * 311.7) * 43758.5453; return v - Math.floor(v); };

// Yolun eksen boyunca giden kısmını ayırır: yol o kısma kısalır (eksende: c), artan uçlar yeni yol olarak döner (ortak köşe korunur)
function yolBol(yollar, c, X) {
  const yeni = [], tol = c.tek ? 5 : 12, UZAK = { u: Infinity, s: 0 }; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < X.E.length; i += 2) { x0 = Math.min(x0, X.E[i]); x1 = Math.max(x1, X.E[i]); z0 = Math.min(z0, X.E[i + 1]); z1 = Math.max(z1, X.E[i + 1]); }
  const iz = (x, z) => (x < x0 - tol - 1 || x > x1 + tol + 1 || z < z0 - tol - 1 || z > z1 + tol + 1 ? UZAK : X.izdusum(x, z)); // eksenin kutusuna uzak nokta zaten içeride sayılmaz
  for (const y of yollar) {
    if (y.k || y.cadde || !y.p || (c.tek ? y.ty || y.s === 'yaya' : y.ty !== 1 || y.ad !== c.ad)) continue;
    const ic = (q) => q.u <= tol && q.s > 0.01 && q.s < X.boy - 0.01, p = y.p.slice(0, 2); let en = null;
    for (let i = 2; i < y.p.length; i += 2) { // eksenin başladığı ve bittiği yere köşe: yol tam orada bölünsün
      const ax = y.p[i - 2], az = y.p[i - 1], dx = y.p[i] - ax, dz = y.p[i + 1] - az, m = Math.max(1, Math.ceil(Math.hypot(dx, dz))); let o = ic(iz(ax, az));
      for (let k = 1; k < m; k++) { const x = r2(ax + (dx * k) / m), z = r2(az + (dz * k) / m), v = ic(iz(x, z)); if (v !== o) { p.push(x, z); } o = v; } p.push(y.p[i], y.p[i + 1]);
    }
    const n = p.length / 2, I = Array.from({ length: n }, (_, i) => iz(p[i * 2], p[i * 2 + 1]));
    for (let i = 0; i < n; i++) if (ic(I[i])) { let j = i; while (j + 1 < n && ic(I[j + 1])) j++; if (!en || j - i > en[1] - en[0]) en = [i, j]; i = j; }
    if (!en || Math.abs(I[en[1]].s - I[en[0]].s) < Math.min(40, X.boy * 0.3)) continue; const [i, j] = en, tum = p;
    const goz = (k) => { let s = 0; for (let q = 1; q <= k; q++) s += Math.hypot(tum[q * 2] - tum[q * 2 - 2], tum[q * 2 + 1] - tum[q * 2 - 1]); return Math.floor(s / 25); }, ton = (a, b) => (y.ton ? { ton: y.ton.slice(goz(a), goz(b) + 1) } : {}), orta = ton(i, j); // ton: 25 m'de bir harf (yol-ton.json)
    if (i > 0) yeni.push({ ...y, p: tum.slice(0, i * 2 + 2), ...ton(0, i) }); if (j < n - 1) yeni.push({ ...y, p: tum.slice(j * 2), ...ton(j, n - 1) }); y.p = tum.slice(i * 2, j * 2 + 2); Object.assign(y, orta); y.eksende = c;
  }
  return yeni;
}

export function caddeVeri(sehir, C) {
  CADDELER = []; if (!Array.isArray(sehir?.yollar) || !C?.length) return { kol: 0 };
  C = C.filter((c) => YENI || !c.yalnizYeni); if (YENI) C = C.map((c) => (c.yeni ? { ...c, ...c.yeni } : c));
  const ARA = 14, SOLMA = 34, uclar = []; let kolSay = 0; const tasinan = new Map(), an = (x, z) => Math.round(x * 20) + '_' + Math.round(z * 20);
  for (const c of C) {
    const X = eksenKur(c.eksen), uzak = c.tek ? 0 : c.refuj / 2 + c.g / 2, kollar = []; if (c.bol) sehir.yollar.push(...yolBol(sehir.yollar, c, X));
    const agirlik = (s) => { const t = Math.max(0, Math.min(1, Math.min(s, X.boy - s) / SOLMA)); return t * t * (3 - 2 * t); }; // eksenin iki ucunda haritadaki yerine döner
    for (const y of sehir.yollar) {
      if ((c.bol ? !y.eksende || y.eksende !== c : y.ty !== 1 || y.s !== 'ana') || y.cadde || !y.p || y.p.length < 4) continue;
      const I = []; for (let i = 0; i < y.p.length; i += 2) I.push(X.izdusum(y.p[i], y.p[i + 1]));
      if (!c.bol && I.some((q) => q.u > ARA + (q.s <= 0.01 || q.s >= X.boy - 0.01 ? 12 : 0)) || Math.abs(I.at(-1).s - I[0].s) < 6) continue;
      const yon = Math.sign(I.at(-1).s - I[0].s), [a, b] = [y.p.slice(0, 2), y.p.slice(-2)]; if (!c.bol && (((b[0] - a[0]) * I[0].tx + (b[1] - a[1]) * I[0].tz) * yon) <= 0) continue;
      const p = []; const it = (q, x, z) => { const w = agirlik(q.s), h = X.yer(q.s, uzak * yon); return [r2(x + (h.x - x) * w), r2(z + (h.z - z) * w)]; };
      I.forEach((q, i) => {
        if (i) { // kol eksenin kıvrımını izlesin: iki köşe arasındaki eksen noktaları
          const o = I[i - 1], ara = []; for (let k = 0; k < X.L.length; k++) { const s = X.L[k]; if ((s - o.s) * yon > 4 && (q.s - s) * yon > 4) ara.push(s); } if (yon < 0) ara.reverse();
          for (const s of ara) { const t = (s - o.s) / (q.s - o.s), n = it({ s }, y.p[i * 2 - 2] + (y.p[i * 2] - y.p[i * 2 - 2]) * t, y.p[i * 2 - 1] + (y.p[i * 2 + 1] - y.p[i * 2 - 1]) * t); p.push(...n); }
        }
        const n = it(q, y.p[i * 2], y.p[i * 2 + 1]); tasinan.set(an(y.p[i * 2], y.p[i * 2 + 1]), n); p.push(...n);
      });
      kollar.push({ y, p });
    }
    for (const { y, p } of kollar) { y.p = p; delete y.eksende; if (c.tek) { const g0 = y.g; y.g = c.g * 2 + c.refuj; y.ortaRefuj = 1; for (const uc of [0, 1]) uclar.push([c, y, uc, g0]); } else { y.g = c.g; y.cadde = c.ad; } kolSay++; }
    // refüjü kesen yollar (dönüş bağlantısı, kavşak) kendiliğinden açıklık olur
    CADDELER.push({ ...c, X, bosluk: c.bosluk.map((q) => [...q]) });
  }
  for (const y of sehir.yollar) if (!y.cadde && !y.ortaRefuj && y.p) for (let i = 0; i < y.p.length; i += 2) { const n = tasinan.get(an(y.p[i], y.p[i + 1])); if (n) { y.p[i] = n[0]; y.p[i + 1] = n[1]; } }
  // tek çizgili yolun iki ucunda en, haritadakine basamak yapmadan iner: gittikçe daralan dolgu
  for (const [, y, uc, g0] of uclar) { const e = uc ? y.p.slice(-2) : y.p.slice(0, 2), k = sehir.yollar.find((q) => q !== y && !q.k && q.p && ((q.p[0] === e[0] && q.p[1] === e[1] && uc) || (q.p.at(-2) === e[0] && q.p.at(-1) === e[1] && !uc)) && Math.abs(q.g - g0) < 0.1); if (!k) continue;
    const P = []; for (let i = 0; i < k.p.length; i += 2) P.push([k.p[i], k.p[i + 1]]); if (!uc) P.reverse(); const M = 5, ADIM = 3.5; let s0 = 0, i = 1, a = P[0]; const cizgi = [a];
    while (i < P.length && cizgi.length <= M) { const L = Math.hypot(P[i][0] - a[0], P[i][1] - a[1]); if (s0 + L >= ADIM) { const t = (ADIM - s0) / L; a = [r2(a[0] + (P[i][0] - a[0]) * t), r2(a[1] + (P[i][1] - a[1]) * t)]; cizgi.push(a); s0 = 0; } else { s0 += L; a = P[i++]; } }
    for (let m = 1; m < cizgi.length; m++) (sehir.yolDolgu ??= []).push({ s: 'ana', g: y.g - ((y.g - g0) * (m - 0.5)) / M, p: [...cizgi[m - 1], ...cizgi[m]], ty: 1, dolgu: 1 }); }
  const kova = new Map(), KV = 40; // kola bağlı olmayan yol parçaları: direk yola dikilmesin
  for (const y of sehir.yollar) { if (y.cadde || y.ortaRefuj || !y.p || y.k) continue; for (let i = 2; i < y.p.length; i += 2) { const q = [y.p[i - 2], y.p[i - 1], y.p[i], y.p[i + 1], y.g / 2]; for (let a = Math.floor((Math.min(q[0], q[2]) - 8) / KV); a <= Math.floor((Math.max(q[0], q[2]) + 8) / KV); a++) for (let b = Math.floor((Math.min(q[1], q[3]) - 8) / KV); b <= Math.floor((Math.max(q[1], q[3]) + 8) / KV); b++) { const k = a + ',' + b; (kova.get(k) ?? kova.set(k, []).get(k)).push(q); } } }
  const yolda = (x, z, pay) => (kova.get(Math.floor(x / KV) + ',' + Math.floor(z / KV)) ?? []).some(([a, b, c, d, g]) => { const dx = c - a, dz = d - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a + dx * t - x, b + dz * t - z) < g + pay; });
  const binalar = (sehir.binalar ?? []).filter((b) => b.p?.length >= 6), BK = 60, bn = (a, b) => a * 100003 + b; let binaKova = null; // binalar ilk köşesine göre 60 m'lik karelerde
  const yakinBina = (x, z) => { if (!binaKova) { binaKova = new Map(); for (const b of binalar) { const k = bn(Math.floor(b.p[0] / BK), Math.floor(b.p[1] / BK)); (binaKova.get(k) ?? binaKova.set(k, []).get(k)).push(b); } } const a = Math.floor(x / BK), c = Math.floor(z / BK); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (binaKova.get(bn(a + i, c + j))?.some((b) => Math.abs(b.p[0] - x) < 60 && Math.abs(b.p[1] - z) < 60 && icindeMi(x, z, b.p))) return true; return false; };
  // yeni yerine oturan kola değen bina köşesi en çok 1,6 m dışarı itilir; asfaltta kalan ağaç ve bahçe duvarı kalkar
  const kenarda = (x, z, pay) => { for (const c of CADDELER) { const [a, b, e, f] = c.kutu; if (x < a || x > e || z < b || z > f) continue; const q = c.X.izdusum(x, z), lim = c.refuj / 2 + c.g + pay; if (q.s > 0.5 && q.s < c.X.boy - 0.5 && q.u < lim) return { q, lim, c }; } return null; };
  for (const c of CADDELER) { let a = 1e9, b = 1e9, e = -1e9, f = -1e9; for (let i = 0; i < c.eksen.length; i += 2) { a = Math.min(a, c.eksen[i]); e = Math.max(e, c.eksen[i]); b = Math.min(b, c.eksen[i + 1]); f = Math.max(f, c.eksen[i + 1]); } c.kutu = [a - 12, b - 12, e + 12, f + 12]; }
  let itilen = 0; for (const b of binalar) for (let i = 0; i < b.p.length; i += 2) { const k = kenarda(b.p[i], b.p[i + 1], 0.9); if (!k) continue; const g = k.lim - k.q.u; if (g > 1.6) continue; const y = Math.sign(k.q.d) || 1; b.p[i] = r2(b.p[i] - k.q.tz * y * g); b.p[i + 1] = r2(b.p[i + 1] + k.q.tx * y * g); itilen++; }
  const n0 = sehir.mahalleAgac?.length ?? 0; sehir.mahalleAgac = (sehir.mahalleAgac ?? []).filter(([x, z]) => !kenarda(x, z, 0.8)); const agacSilinen = n0 - sehir.mahalleAgac.length, agac = sehir.mahalleAgac;
  let duvarSilinen = 0; if (sehir.mahalleDuvar) sehir.mahalleDuvar = sehir.mahalleDuvar.filter((w) => { const p = w.p ?? w; for (let i = 0; i < p.length; i += 2) if (kenarda(p[i], p[i + 1], 0.2)) { duvarSilinen++; return false; } return true; });
  for (const c of CADDELER) {
    const { X } = c;
    if (!c.kesmez) for (let s = 4; s < X.boy - 4; s += 2) { const q = X.yer(s); if (yolda(q.x, q.z, 0.3)) c.bosluk.push([s - 3, s + 3]); }
    // iki uçta kollar haritadaki yerine dönerken araları daralır: refüjün 0,35 m'den çok yola taştığı yer açıklık olur (bordür ve ağaç yolun üstünde kalıyordu)
    const kol = c.tek ? [] : sehir.yollar.filter((y) => y.cadde === c.ad), kolda = (x, z, pay) => kol.some((y) => { for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], dx = y.p[i] - ax, dz = y.p[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * t - x, az + dz * t - z) < y.g / 2 + pay) return true; } return false; });
    { const dar = (s) => [1, -1].some((w) => { const q = X.yer(s, (c.refuj / 2) * w); return kolda(q.x, q.z, -0.35); }); let u0 = 0, u1 = 0; if (kol.length) for (let s = 1; s <= Math.min(60, X.boy / 3); s++) { if (dar(s)) u0 = s; if (dar(X.boy - s)) u1 = s; } if (u0) c.bosluk.push([0, u0 + 1]); if (u1) c.bosluk.push([X.boy - u1 - 1, X.boy]); }
    c.bosluk.sort((a, b) => a[0] - b[0]); const B = []; for (const q of c.bosluk) { const o = B.at(-1); if (o && q[0] < o[1] + 5) o[1] = Math.max(o[1], q[1]); else B.push([Math.max(0, q[0]), Math.min(X.boy, q[1])]); } c.bosluk = B;
    c.parca = []; let bas = 0; for (const [a, b] of [...B, [X.boy, X.boy]]) { if (a - bas > 5) c.parca.push([bas, a]); bas = b; }
    for (const [a, b] of B) { const p = [], s0 = Math.max(0, a - 1), s1 = Math.min(X.boy, b + 1); if (s1 - s0 < 1.5) continue; for (let i = 0, n = Math.max(1, Math.ceil((s1 - s0) / 6)); i <= n; i++) { const q = X.yer(s0 + ((s1 - s0) * i) / n); p.push(r2(q.x), r2(q.z)); } (sehir.yolDolgu ??= []).push({ s: 'ana', g: c.refuj + (kol.length && (s0 === 0 || s1 === X.boy) ? 4.6 : 0.6), /* uçta kolların arası eksenden kayık: dolgu geniş */ p, ty: 1, dolgu: 1 }); }
    let k = 0; if (!c.orta) for (const [a, b] of c.parca) for (let s = a + 3.5; s < b - 3; s += 5.2) { k++; if (rast(k, 3) > 0.93 || (c.ortaDirek && Math.abs(((s - 1.5 + c.ortaDirek.ara * 1.5) % c.ortaDirek.ara) - c.ortaDirek.ara + 1.5) < 1.5) || c.agacsiz?.some((q) => s > q[0] && s < q[1])) continue; const q = X.yer(s + (rast(k, 1) - 0.5) * 0.8); const iri = c.iriAgac && rast(k, 5) < c.iriAgac ? 1 : 0; agac.push(c.siraAgac ? [r2(q.x), r2(q.z), 5, r2(c.siraAgac[0] + (c.siraAgac[1] - c.siraAgac[0]) * rast(k, 2)), 0, r2(c.siraAgac[2] * (0.85 + 0.3 * rast(k, 6)))] : [r2(q.x), r2(q.z), iri, r2(iri ? 3 + rast(k, 2) : 3.1 + rast(k, 2) * 1.6)]); }
    c.direk = []; const D = c.refuj / 2 + c.g + 0.75; // iki kaldırımda karşılıklı
    const od = c.orta ?? c.ortaDirek; if (od) { for (let s = od.ara / 2, n = 0; s < X.boy - 2; s += od.ara) if (c.parca.some(([a, b]) => s > a + 0.8 && s < b - 0.8)) c.direk.push({ ...X.yer(s), s, y: n++ % 2 ? 1 : -1 }); continue; }
    for (let s = 14; s < X.boy - 8; s += 30) for (const y of [1, -1]) { const q = X.yer(s + (y > 0 ? 0 : 3), D * y); if (!yolda(q.x, q.z, 0.7) && !kolda(q.x, q.z, 0.35) && !yakinBina(q.x, q.z)) c.direk.push({ ...q, y }); }
  }
  // sokak.js bu listeden yalnız dış kaldırımın enini okur; eksen boş: refüjü refuj.js değil bu modül çizer
  sehir.caddeler = [...(sehir.caddeler ?? []), ...[...new Map(CADDELER.filter((c) => !c.tek).map((c) => [c.ad, c])).values()].map((c) => ({ ad: c.ad, kaldirim: c.kaldirim, refuj: c.refuj, g: c.g, eksen: [], bosluk: [] }))];
  return { kol: kolSay, parca: CADDELER.reduce((t, c) => t + c.parca.length, 0), direk: CADDELER.reduce((t, c) => t + c.direk.length, 0), acik: CADDELER.map((c) => c.bosluk.length), itilen, agacSilinen, duvarSilinen };
}
export const caddeler = () => CADDELER; // denetim betiği (araclar/ilce-cadde-dene.mjs)

// ---- doku: üstte kırmızı-beyaz bordür (2 m'de bir döner), ortada refüj toprağı ve otu (4 m), altta düz beyaz ----
// Yenilenen ilçede doku iki kat yüksek: alt yarı çit (4 m; yazın yeşil yaprak, kışın kahverengi dal), bordür turuncu-beyaz (m01, m05, m14)
const V = Object.fromEntries(Object.entries({ bordur: [0.78, 0.97], ot: [0.28, 0.72], duz: [0.06, 0.18] }).map(([k, q]) => [k, YENI ? q.map((v) => 0.5 + v / 2) : q])), CIT_V = [0.02, 0.48];
function doku(kis) {
  const c = document.createElement('canvas'); c.width = 256; c.height = YENI ? 512 : 256; const g = c.getContext('2d'); let t = 5; const r = () => { t = (Math.imul(t, 1664525) + 1013904223) >>> 0; return t / 4294967296; };
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? (YENI ? '#cf4f27' : '#b8322f') : '#e6e2da'; g.fillRect(i * 64, 0, 64, 62); g.fillStyle = 'rgba(40,36,32,0.55)'; g.fillRect(i * 64, 0, 1.5, 62); }
  for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(70,62,54,${0.05 + r() * 0.12})`; g.fillRect(r() * 256, r() * 62, 2 + r() * 7, 1 + r() * 2); }
  g.fillStyle = kis ? '#7b6b55' : '#6e6a44'; g.fillRect(0, 62, 256, 136);
  for (let i = 0; i < 2600; i++) { const a = r(); g.fillStyle = a < 0.4 ? (kis ? '#8d7c61' : '#7f8b46') : a < 0.75 ? (kis ? '#6a5b47' : '#566b30') : '#8a7a5e'; g.fillRect(r() * 256, 64 + r() * 132, 1 + r() * 2.4, 1 + r() * 3.4); }
  if (YENI) { // çit: budanmış sık yaprak; altı koyu, üstü ışıklı
    const R = kis ? ['#5a4836', '#6d5843', '#7d6850', '#4a3b2d', '#8a7459'] : ['#4a6130', '#5b7638', '#6b8844', '#3b5028', '#7f9a50']; const z = g.createLinearGradient(0, 256, 0, 512); z.addColorStop(0, kis ? '#6a5743' : '#55703a'); z.addColorStop(1, kis ? '#3d3227' : '#2c3c20'); g.fillStyle = z; g.fillRect(0, 256, 256, 256);
    for (let i = 0; i < 3400; i++) { const x = r() * 256, y = 256 + r() * 254, k = 1 - (y - 256) / 256; g.globalAlpha = 0.35 + 0.6 * k * r(); g.fillStyle = R[Math.floor(r() * 5)]; const b = 1.2 + r() * 2.6; g.beginPath(); g.ellipse(x, y, b, b * 0.55, r() * 3, 0, 7); g.fill(); if (x < 5) { g.beginPath(); g.ellipse(x + 256, y, b, b * 0.55, 0, 0, 7); g.fill(); } } g.globalAlpha = 1;
    if (kis) for (let i = 0; i < 2300; i++) { // dala oturmuş kar: üstte sık, ortada seyrek, dipte kürenmiş kar (m12: refüj karda neredeyse bembeyaz)
      const q = r(), y = 256 + 254 * (q < 0.62 ? r() * r() : q < 0.8 ? 1 - r() * r() * 0.35 : r()), x = r() * 256, b = 2 + r() * 4.2; g.fillStyle = r() < 0.7 ? '#e6eaee' : '#cdd4da'; g.globalAlpha = 0.65 + 0.35 * r(); for (const X of x < 8 ? [x, x + 256] : [x]) { g.beginPath(); g.ellipse(X, y, b * 1.5, b * 0.62, (r() - 0.5) * 0.5, 0, 7); g.fill(); } } g.globalAlpha = 1;
  }
  const d = new THREE.CanvasTexture(c); d.colorSpace = THREE.SRGBColorSpace; d.wrapS = THREE.RepeatWrapping; d.anisotropy = 8; return d;
}

export function caddeKur(zemin, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'bulvar'; if (!CADDELER.length) return { grup, sayi: { cizim: 0, ucgen: 0 } };
  const kati = [], direk = [], ayak = [], ust = []; // refüj parmaklığı, direkler, üst geçidin ayakları: içinden geçilmez
  const PARCA = 560, YUK = 0.17, renk = new THREE.Color(), K = [];
  const kap = () => ({ P: [], N: [], U: [], R: [], I: [] });
  const dortgen = (A, a, b, c, d, n, uv, rk) => { // köşeler sırayla; yüz n'e baksın
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], on = (e[1] * f[2] - e[2] * f[1]) * n[0] + (e[2] * f[0] - e[0] * f[2]) * n[1] + (e[0] * f[1] - e[1] * f[0]) * n[2] >= 0, k = A.P.length / 3;
    A.P.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) A.N.push(...n); A.U.push(...uv); renk.set(rk); for (let i = 0; i < 4; i++) A.R.push(renk.r, renk.g, renk.b); A.I.push(...(on ? [k, k + 1, k + 2, k, k + 2, k + 3] : [k, k + 2, k + 1, k, k + 3, k + 2]));
  };
  const DUZ = [0.1, V.duz[0], 0.4, V.duz[0], 0.4, V.duz[1], 0.1, V.duz[1]];
  const boru = (A, P, rr, rk, n) => { // P: [[x, y, z], …], rr: yarıçaplar; n köşeli
    const H = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...t) || 1, T = t.map((q) => q / l), u0 = Math.abs(T[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]; let u = [T[1] * u0[2] - T[2] * u0[1], T[2] * u0[0] - T[0] * u0[2], T[0] * u0[1] - T[1] * u0[0]]; const m = Math.hypot(...u); u = u.map((q) => q / m); const w = [T[1] * u[2] - T[2] * u[1], T[2] * u[0] - T[0] * u[2], T[0] * u[1] - T[1] * u[0]]; return Array.from({ length: n }, (_, k) => { const f = (k / n) * 6.2832, c = Math.cos(f), s = Math.sin(f), N = [0, 1, 2].map((q) => u[q] * c + w[q] * s); return [p.map((q, j) => q + N[j] * rr[i]), N]; }); });
    for (let i = 1; i < P.length; i++) for (let k = 0; k < n; k++) { const m = (k + 1) % n, a = H[i - 1][k], b = H[i - 1][m], c = H[i][m], d = H[i][k], N = [0, 1, 2].map((q) => (a[1][q] + b[1][q]) / 2); dortgen(A, a[0], b[0], c[0], d[0], N, DUZ, rk); }
  };
  const kutu = (A, o, u, w, en, boy, y0, y1, rk) => { // o: orta, u ve w: yatay birim yönler
    const q = (a, b, y) => [o[0] + u[0] * a * en / 2 + w[0] * b * boy / 2, y, o[2] + u[1] * a * en / 2 + w[1] * b * boy / 2];
    for (const s of [1, -1]) { dortgen(A, q(s, -1, y0), q(s, 1, y0), q(s, 1, y1), q(s, -1, y1), [u[0] * s, 0, u[1] * s], DUZ, rk); dortgen(A, q(-1, s, y0), q(1, s, y0), q(1, s, y1), q(-1, s, y1), [w[0] * s, 0, w[1] * s], DUZ, rk); }
    dortgen(A, q(-1, -1, y1), q(1, -1, y1), q(1, 1, y1), q(-1, 1, y1), [0, 1, 0], DUZ, rk); dortgen(A, q(-1, -1, y0), q(1, -1, y0), q(1, 1, y0), q(-1, 1, y0), [0, -1, 0], DUZ, rk);
  };
  const yolY = (x, z) => zemin.kopruY?.(x, z) ?? zemin.yolYuzey?.y(x, z) ?? zemin.y(x, z) + 0.5;
  for (const c of CADDELER) {
    const { X } = c, h = c.refuj / 2, B = 0.2, adet = Math.max(1, Math.round(X.boy / PARCA)), T = Array.from({ length: adet }, () => ({ g: kap(), l: kap() })), sec = (s) => T[Math.min(adet - 1, Math.max(0, Math.floor((s / X.boy) * adet)))];
    // refüj: bordür kenara en yakın asfaltın kotundan; üstü ot ve toprak
    for (const [s0, s1] of c.parca) {
      const L = s1 - s0, d = [0, 0.35, 0.9]; for (let i = 1, n = Math.max(1, Math.round((L - 1.8) / (mobil ? 7 : 5))); i < n; i++) d.push(0.9 + ((L - 1.8) * i) / n); d.push(L - 0.9, L - 0.35, L);
      const en = (t) => { const q = Math.min(t, L - t); return q >= 0.9 ? h : h * (0.45 + 0.55 * Math.sqrt(1 - (1 - q / 0.9) ** 2)); };
      const kes = d.map((t) => { const e = en(t), o = X.yer(s0 + t), kot = [1, -1].map((y) => { const k = X.yer(s0 + t, (h + 0.25) * y); return yolY(k.x, k.z); }), n = (a, y) => [o.x - o.tz * a, y, o.z + o.tx * a]; return { t: s0 + t, o, r: { alt: n(e, kot[0] - 0.1), dis: n(e, kot[0] + YUK), ic: n(e - B, kot[0] + YUK), ot: n(e - B, kot[0] + YUK - 0.03) }, l: { alt: n(-e, kot[1] - 0.1), dis: n(-e, kot[1] + YUK), ic: n(B - e, kot[1] + YUK), ot: n(B - e, kot[1] + YUK - 0.03) } }; });
      for (let i = 1; i < kes.length; i++) {
        const a = kes[i - 1], b = kes[i]; ust.push([Math.min(a.o.x, b.o.x) - h, Math.min(a.o.z, b.o.z) - h, Math.max(a.o.x, b.o.x) + h, Math.max(a.o.z, b.o.z) + h]); const A = sec(a.t).g, u0 = a.t / 2, u1 = b.t / 2, bet = !!c.orta, bv = bet ? DUZ : [u0, V.bordur[0], u1, V.bordur[0], u1, V.bordur[1], u0, V.bordur[1]];
        for (const [k, y] of [['r', 1], ['l', -1]]) { const n = [-a.o.tz * y, 0, a.o.tx * y]; dortgen(A, a[k].alt, b[k].alt, b[k].dis, a[k].dis, n, bv, bet ? '#cfc8ba' : '#ffffff'); dortgen(A, a[k].dis, b[k].dis, b[k].ic, a[k].ic, [0, 1, 0], bv, bet ? '#d6d0c3' : '#ffffff'); }
        dortgen(A, a.r.ot, b.r.ot, b.l.ot, a.l.ot, [0, 1, 0], bet ? DUZ : [a.t / 4, V.ot[0], b.t / 4, V.ot[0], b.t / 4, V.ot[1], a.t / 4, V.ot[1]], bet ? '#a9a295' : '#ffffff');
        // orta.parmaklik: boyu; iki: ortada tek sıra yerine iki kenarda (Eleşkirt, Yunus Emre Caddesi), aralarında dik çubuklar (yalnız masaüstü); parmaklikRenk: rengi
        if (c.orta?.parmaklik) { const H = c.orta.parmaklik, rk = c.orta.parmaklikRenk ?? '#4c5357'; for (const w of c.orta.iki ? [0.07, 0.93] : [0.5]) { const m = (q, y) => [0, 1, 2].map((e) => q.r.ic[e] * w + q.l.ic[e] * (1 - w) + (e === 1 ? y : 0)); { const u = m(a, 0), v = m(b, 0); kati.push([u[0], u[2], v[0], v[2], 0.15]); }
          for (const y of mobil ? [H] : [H, H * (c.orta.iki ? 0.2 : 0.5)]) boru(A, [m(a, y), m(b, y)], [0.028, 0.028], rk, 3); if (b.t - a.t > 1) boru(A, [m(a, -0.05), m(a, H + 0.05)], [0.035, 0.035], rk, 3);
          if (c.orta.iki && !mobil && b.t - a.t > 1) { const P = m(a, 0), Q = m(b, 0), n = Math.round((b.t - a.t) / 0.45); for (let q = 1; q < n; q++) { const o = [0, 1, 2].map((e) => P[e] + ((Q[e] - P[e]) * q) / n); boru(A, [[o[0], o[1] + H * 0.2, o[2]], [o[0], o[1] + H, o[2]]], [0.014, 0.014], rk, 3); } } } }
      }
      for (const [k, y] of [[kes[0], -1], [kes.at(-1), 1]]) dortgen(sec(k.t).g, k.l.alt, k.r.alt, k.r.dis, k.l.dis, [k.o.tx * y, 0, k.o.tz * y], c.orta ? DUZ : [0, V.bordur[0], 0.5, V.bordur[0], 0.5, V.bordur[1], 0, V.bordur[1]], c.orta ? '#cfc8ba' : '#ffffff');
    }
    // çit: iki yan yüz, üst, iki uç; bordürden 25 cm içeride, boyu hafif dalgalı
    if (c.cit) for (const [p0, p1] of c.parca) {
      const s0 = Math.max(p0 + 1.6, c.cit.s0 ?? 0), s1 = p1 - 1.6; if (s1 - s0 < 3) continue; const w = h - B - (c.cit.pay ?? 0.25), n = Math.max(1, Math.round((s1 - s0) / (mobil ? 5 : 2.5)));
      const kes = Array.from({ length: n + 1 }, (_, i) => { const s = s0 + ((s1 - s0) * i) / n, o = X.yer(s), y = Math.max(...[1, -1].map((q) => { const k = X.yer(s, (h + 0.25) * q); return yolY(k.x, k.z); })) + YUK - 0.05, b = c.cit.yuk * (0.96 + 0.05 * Math.sin(s * 0.9) + 0.04 * Math.sin(s * 2.3)), q = (a, e) => [o.x - o.tz * a, y + e, o.z + o.tx * a]; return { s, o, q, b }; });
      for (let i = 1; i <= n; i++) { const a = kes[i - 1], b = kes[i], A = sec(a.s).g, uv = [a.s / 4, CIT_V[0], b.s / 4, CIT_V[0], b.s / 4, CIT_V[1], a.s / 4, CIT_V[1]];
        for (const y of [1, -1]) dortgen(A, a.q(w * y, 0), b.q(w * y, 0), b.q(w * 0.92 * y, b.b), a.q(w * 0.92 * y, a.b), [-a.o.tz * y * 0.94, 0.34, a.o.tx * y * 0.94], uv, '#ffffff');
        dortgen(A, a.q(w * 0.92, a.b), b.q(w * 0.92, b.b), b.q(-w * 0.92, b.b), a.q(-w * 0.92, a.b), [0, 1, 0], [a.s / 4, 0.3, b.s / 4, 0.3, b.s / 4, 0.48, a.s / 4, 0.48], '#ffffff'); if (!mobil || i % 2) kati.push([...a.q(0, 0).filter((_, k) => k !== 1), ...b.q(0, 0).filter((_, k) => k !== 1), w]); }
      for (const [k, y] of [[kes[0], -1], [kes[n], 1]]) dortgen(sec(k.s).g, k.q(w, 0), k.q(-w, 0), k.q(-w * 0.92, k.b), k.q(w * 0.92, k.b), [k.o.tx * y, 0.2, k.o.tz * y], [0, CIT_V[0], 0.4, CIT_V[0], 0.4, CIT_V[1], 0, CIT_V[1]], '#ffffff');
    }
    // direkler: sarı dipli beyaz gövde, yola uzun, kaldırıma kısa kavisli kol, dikey afiş
    const n = mobil ? 4 : 6; for (const q of c.direk) direk.push([q.x, q.z, 0.3]);
    const od = c.orta ?? c.ortaDirek; if (od) for (const q of c.direk) { // refüjün ortasında çift kollu direk
      const { g: A, l: Lm } = sec(q.s), H = od.yuk, y0 = Math.max(...[1, -1].map((y) => { const k = X.yer(q.s, (h + 0.25) * y); return yolY(k.x, k.z); })) + YUK, nr = [-q.tz, q.tx], w = [q.tx, q.tz], p = (a, y) => [q.x + nr[0] * a, y0 + y, q.z + nr[1] * a];
      boru(A, [p(0, -0.3), p(0, 0.9)], [0.1, 0.09], '#70787c', n); boru(A, [p(0, 0.9), p(0, H)], [0.07, 0.05], '#aeb4b7', n);
      for (const u of [1, -1]) { const K1 = [[0, H - 0.5], [0.7, H - 0.05], [1.7, H + 0.12]].map(([a, y]) => p(a * u, y)); boru(A, K1, [0.045, 0.04, 0.035], '#aeb4b7', mobil ? 3 : 4); const o = p(2 * u, 0); kutu(A, o, nr, w, 0.66, 0.24, y0 + H + 0.08, y0 + H + 0.18, '#8d9396'); const e = (a, b) => [o[0] + nr[0] * a + w[0] * b, y0 + H + 0.065, o[2] + nr[1] * a + w[1] * b]; dortgen(Lm, e(-0.28, -0.09), e(0.28, -0.09), e(0.28, 0.09), e(-0.28, 0.09), [0, -1, 0], DUZ, '#ffffff'); }
    } else for (const q of c.direk) {
      const { g: A, l: Lm } = sec(q.s), y0 = zemin.y(q.x, q.z) + 0.6, ic = [q.tz * q.y, -q.tx * q.y], p = (a, y) => [q.x + ic[0] * a, y0 + y, q.z + ic[1] * a]; // ic: yola doğru
      boru(A, [p(0, -0.3), p(0, 1.5)], [0.13, 0.11], '#d9a72c', n); boru(A, [p(0, 1.5), p(0, 6.9)], [0.095, 0.075], '#e9e7e2', n);
      const kol = (u, k) => (mobil ? [[0, 5.9], [0.9, 7.9], [2.9, 9.2]] : [[0, 5.7], [0.45, 7.1], [1.25, 8.3], [2.2, 8.95], [3.1, 9.2]]).map(([a, y]) => p(a * u, 5.7 + (y - 5.7) * k));
      const yol = kol(1.15, 1), kal = kol(-0.6, 0.66); boru(A, yol, yol.map((_, i) => 0.06 - i * 0.006), '#cfd2d3', mobil ? 3 : 5); boru(A, kal, kal.map((_, i) => 0.05 - i * 0.005), '#cfd2d3', mobil ? 3 : 5);
      for (const [P, u] of [[yol.at(-1), 1], [kal.at(-1), -1]]) { const o = [P[0] + ic[0] * u * 0.3, 0, P[2] + ic[1] * u * 0.3], w = [q.tx, q.tz]; kutu(A, o, ic, w, 0.72, 0.24, P[1] - 0.03, P[1] + 0.08, '#9a9ea1'); const e = (a, b) => [o[0] + ic[0] * a + w[0] * b, P[1] - 0.045, o[2] + ic[1] * a + w[1] * b]; dortgen(Lm, e(-0.3, -0.09), e(0.3, -0.09), e(0.3, 0.09), e(-0.3, 0.09), [0, -1, 0], DUZ, '#ffffff'); }
      if (!mobil) { const m = p(0, 6.98), r = 0.17, U = [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]; for (let i = 0; i < 4; i++) { const a = U[i], b = U[(i + 1) % 4], N = [(a[0] + b[0]) * 0.6, 0.5, (a[2] + b[2]) * 0.6], k = (d, y) => [m[0] + d[0] * r, m[1] + y, m[2] + d[2] * r]; for (const y of [r, -r]) { const T0 = [m[0], m[1] + y, m[2]]; dortgen(Lm, k(a, 0), k(b, 0), T0, T0, [N[0], N[1] * Math.sign(y), N[2]], DUZ, '#f4f2ea'); } } }
      const w = [q.tx, q.tz], f = (b, y, o) => [q.x + ic[0] * (b + 0) - w[0] * 0 + w[0] * o, y0 + y, q.z + ic[1] * b + w[1] * o]; // afiş yola dik, iki yüzlü: gelen sürücüye bakar
      for (const o of [0.015, -0.015]) for (const [a, b, rk] of [[4.75, 5.3, '#b3262b'], [3.35, 4.75, '#efece6'], [2.95, 3.35, '#b3262b']]) dortgen(A, f(0.12, a, o), f(0.84, a, o), f(0.84, b, o), f(0.12, b, o), [w[0] * Math.sign(o), 0, w[1] * Math.sign(o)], DUZ, rk);
    }
    // kemerli çelik üst geçit: güverte 5,4–6 m, iki yanda kafes kemer, uçlarda yol boyunca merdiven
    for (const G of c.ustgecit ?? []) {
      const { g: A } = sec(G.s), S0 = -18.6, S1 = 13.6, M = X.yer(G.s), t = [M.tx, M.tz], nr = [-M.tz, M.tx], Y0 = yolY(X.yer(G.s, 4).x, X.yer(G.s, 4).z), CEL = '#8fa6b4', KOYU = '#5d6f7b', W = 1.25;
      const p = (d, w, y) => [M.x + nr[0] * d + t[0] * w, Y0 + y, M.z + nr[1] * d + t[1] * w], orta = (S0 + S1) / 2, yar = (S1 - S0) / 2, gu = (d) => 5.35 + 0.5 * (1 - ((d - orta) / yar) ** 2), ke = (d) => 5.35 + 3.3 * (1 - ((d - orta) / yar) ** 2), N = mobil ? 8 : 14;
      for (let i = 0; i < N; i++) {
        const a = S0 + ((S1 - S0) * i) / N, b = S0 + ((S1 - S0) * (i + 1)) / N;
        dortgen(A, p(a, -W, gu(a)), p(b, -W, gu(b)), p(b, W, gu(b)), p(a, W, gu(a)), [0, 1, 0], DUZ, '#8b8d8b'); dortgen(A, p(a, -W, gu(a) - 0.3), p(b, -W, gu(b) - 0.3), p(b, W, gu(b) - 0.3), p(a, W, gu(a) - 0.3), [0, -1, 0], DUZ, KOYU);
        for (const y of [1, -1]) {
          dortgen(A, p(a, W * y, gu(a) - 0.3), p(b, W * y, gu(b) - 0.3), p(b, W * y, gu(b) + 0.06), p(a, W * y, gu(a) + 0.06), [t[0] * y, 0, t[1] * y], DUZ, CEL);
          boru(A, [p(a, W * y, ke(a)), p(b, W * y, ke(b))], [0.11, 0.11], CEL, 4); boru(A, [p(a, W * y, gu(a) + 1.1), p(b, W * y, gu(b) + 1.1)], [0.035, 0.035], CEL, 3);
          if (i) boru(A, [p(a, W * y, gu(a)), p(a, W * y, Math.max(gu(a) + 1.1, ke(a)))], [0.045, 0.045], CEL, 3); if (!mobil && i > 1 && i < N - 2) boru(A, [p(a, W * y, gu(a)), p(b, W * y, ke(b))], [0.03, 0.03], CEL, 3);
        }
      }
      for (const [d, y] of [[S0 + 0.6, 1], [S1 - 0.6, 1]]) { // ayak ve merdiven (yol boyunca, 15 m)
        const kot = (w) => { const q = p(d, w, 0); return zemin.y(q[0], q[2]) - Y0; }; for (const w of [-0.9, 0.9]) { const q = p(d, w, 0); ayak.push([q[0], q[2], 0.45]); kutu(A, q, nr, t, 0.35, 0.35, Y0 + kot(w) - 0.3, Y0 + gu(d) - 0.25, KOYU); }
        const L = 11.5, bas = mobil ? 6 : 16, y1 = kot(W + L) + 0.1, yer = (k) => gu(d) + (y1 - gu(d)) * k; for (let i = 0; i < bas; i++) { const a = i / bas, b = (i + 1) / bas, w0 = W + L * a, w1 = W + L * b, e = 0.95, k = yer(b); dortgen(A, p(d - e, w0 * y, k), p(d - e, w1 * y, k), p(d + e, w1 * y, k), p(d + e, w0 * y, k), [0, 1, 0], DUZ, '#9a9c99'); dortgen(A, p(d - e, w0 * y, yer(a)), p(d + e, w0 * y, yer(a)), p(d + e, w0 * y, k), p(d - e, w0 * y, k), [t[0] * y, 0, t[1] * y], DUZ, '#7f8280'); }
        for (const e of [-0.95, 0.95]) { const n0 = [nr[0] * Math.sign(e), 0, nr[1] * Math.sign(e)]; dortgen(A, p(d + e, W * y, yer(0) - 0.35), p(d + e, (W + L) * y, yer(1) - 0.35), p(d + e, (W + L) * y, yer(1) + 0.1), p(d + e, W * y, yer(0) + 0.1), n0, DUZ, CEL); dortgen(A, p(d + e, W * y, yer(0) - 0.35), p(d + e, (W + L) * y, yer(1) - 0.35), p(d + e, (W + L) * y, yer(1) + 0.1), p(d + e, W * y, yer(0) + 0.1), n0.map((q) => -q), DUZ, CEL); boru(A, [p(d + e, W * y, yer(0) + 1), p(d + e, (W + L) * y, yer(1) + 1)], [0.035, 0.035], CEL, 3); for (let i = 0; i <= 5; i++) { const k = i / 5, w = (W + L * k) * y; boru(A, [p(d + e, w, yer(k)), p(d + e, w, yer(k) + 1)], [0.025, 0.025], CEL, 3); } }
      }
    }
    K.push(...T);
  }
  const mal = (o) => { const m = AYAR.malzeme?.('bina', o, THREE) ?? new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0, ...o }); m.userData.outlineParameters = { visible: false }; return m; };
  const tarayici = typeof document !== 'undefined', D = tarayici ? { yaz: doku(false), kis: doku(true) } : null, gm = mal({ vertexColors: true, map: D?.yaz ?? null }), lm = mal({ vertexColors: true, emissive: '#ffdca0', emissiveIntensity: 0 });
  let ucgen = 0, cizim = 0;
  for (const t of K) for (const [A, m, ad] of [[t.g, gm, 'bulvar_govde'], [t.l, lm, 'bulvar_isik']]) {
    if (!A.I.length) continue; const g = new THREE.BufferGeometry(), [kx, ky, kz] = A.P; // köşeler parçanın kendi başına göre (float32 titremesin)
    for (let i = 0; i < A.P.length; i += 3) { A.P[i] -= kx; A.P[i + 1] -= ky; A.P[i + 2] -= kz; }
    g.setAttribute('position', new THREE.Float32BufferAttribute(A.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(A.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(A.R, 3)); g.setIndex(A.I); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, m); o.name = ad; o.position.set(kx, ky, kz); o.receiveShadow = true; o.castShadow = m === gm && !mobil; grup.add(o); ucgen += A.I.length / 3; cizim++;
  }
  if (D && grup.children[0]) grup.children[0].onBeforeRender = () => { const t = globalThis.__agridaHavaU?.kar?.value > 0.35 ? D.kis : D.yaz; if (gm.map !== t) gm.map = t; }; // yalnız doku değişir, gölgelendirici aynı
  grup.updateMatrixWorld(true); grup.traverse((o) => { o.matrixAutoUpdate = false; });
  katiEkle(zemin, kati); inceEngelEkle(zemin, { daire: [...direk, ...ayak] }); cizilendeYuru(zemin, grup, ust); // refüjün üstünde yürünür
  let son = -1; const geceAyarla = (g = 0) => { const v = Math.round(g * 20) / 20; if (v !== son) { son = v; lm.emissiveIntensity = 0.02 + v * 2.2; } }; geceAyarla(0);
  // gece asfalta düşen ışık halkaları (isik-havuzu.js): lamba başlarının yeri
  const lambalar = CADDELER.flatMap((c) => c.direk.map((q) => { const od = c.orta ?? c.ortaDirek, k = od ? 2 : 3.7; return [q.x + q.tz * q.y * k, zemin.y(q.x, q.z) + (od ? od.yuk + 0.7 : 9.75), q.z - q.tx * q.y * k]; }));
  grup.userData.lambalar = lambalar;
  return { grup, geceAyarla, lambalar, sayi: { cizim, ucgen } };
}
