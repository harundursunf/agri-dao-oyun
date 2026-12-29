// Doğubayazıt'ın tozlu ara sokaklarında yol kenarının dağınıklığı (videolar v07, v13 ve uydu): boş arsada moloz, toprak, çakıl ve kum yığını, briket
// istifi; bahçe duvarının dibinde odun, tezek, kömür, varil, hurda lastik, çöp torbası. Evin avlusu ilce-hayat.js'in işidir, eşya biçimleri de oradan.
//   sokakYasamKur(sehir, zemin, { yd, dizin, duvar, malzeme, mobil, bos }) → { ag, sayi(), hepsi() } ya da null
// Yer elle yazılmaz: sokağın iki yanında ~18 m'de bir aday; tohum yerden gelir, aynı köşe hep aynı görünür. Hiçbir şey yola, bahçe kapısının ve binanın önüne,
// yapı alanına girmez. 64 m'lik karolar kamera yaklaşınca hesaplanır; çizilen yalnız yakındaki eşya, hepsi tek çizim (BatchedMesh, sabit havuz).
import * as THREE from './lib/three.module.js';
import { inceEngelEkle } from './ince-engel.js';

// Durağan içe aktarılmaz: ilce-hayat.js 'three' adını sayfanın haritasından çözer, tarayıcısız denemelerde harita yok (sahne.js → sokak.js oradan da açılır).
// Veri adımında yüklenir (sokak-kenar.js); yüklenemezse eşya çizilmez.
let ESYA = null, esyaBicimi = null, oturt = null;
export const esyaYukle = () => import('./ilce-hayat.js').then((m) => { ({ ESYA, esyaBicimi, oturt } = m); }, () => {});

const T = 64, ARA = 18, BOS = [-3600, -3250, -2200, -2350]; // karo, aday aralığı (m) · BOS: eşya konmayan alan (İshakpaşa yolunun iki yanı sokak-kenar.js'in)
const karma = (i, t) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(t + 0x165667b1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
const LIN = {}, lin = (h) => (LIN[h] ??= [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }));

// ================= biçimler: konum, yön ve doğrusal renk; esyaBicimi ile aynı düzen (dizinsiz üçgen) =================
export class Yigin {
  constructor(tohum) { this.p = []; this.n = []; this.c = []; this.t = tohum; this.i = 0; }
  r() { return karma(this.i++, this.t); }
  uc(a, b, c, na, nb, nc, r, s = r, t = r) { this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); this.c.push(...r, ...s, ...t); }
  // R yarıçaplı, H boyunda düzensiz küme; kenarı toprağa 8 cm gömülü. f(x, z): o noktada kümenin üstü
  kume(R, H, renkler, n, m, { x0 = 0, z0 = 0, basik = 1.5, puru = 0.2 } = {}) {
    const kay = this.r() * 6.3, k1 = this.r() * 6.3, f = (x, z) => { const u = x - x0, v = z - z0, a = Math.atan2(v, u), q = Math.hypot(u, v) / (R * (1 + 0.13 * Math.sin(a * 2 + kay) + 0.08 * Math.sin(a * 5 + k1))); return H * (1 - q ** basik) * (1 + puru * (Math.sin(u * 5.1 + kay) * Math.sin(v * 4.3 + k1) + 0.45 * Math.sin(u * 11.7 + k1) * Math.sin(v * 13.1))) - 0.08 * q; };
    const K = [], N = [], C = []; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + (j & 1 ? Math.PI / n : 0), q = (j / m) * (1 + 0.13 * Math.sin(a * 2 + kay) + 0.08 * Math.sin(a * 5 + k1)), x = x0 + Math.cos(a) * R * q, z = z0 + Math.sin(a) * R * q, e = 0.06, gx = (f(x + e, z) - f(x - e, z)) / (2 * e), gz = (f(x, z + e) - f(x, z - e)) / (2 * e), l = Math.hypot(gx, 1, gz); K.push([x, j === m ? -0.08 : f(x, z), z]); N.push([-gx / l, 1 / l, -gz / l]); const b = renkler[Math.floor(this.r() * renkler.length)], k = 0.86 + this.r() * 0.26 - (j === m ? 0.12 : 0); C.push([b[0] * k, b[1] * k, b[2] * k]); }
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; if (j & 1) { this.uc(K[a], K[b], K[d], N[a], N[b], N[d], C[a], C[b], C[d]); this.uc(K[a], K[d], K[c], N[a], N[d], N[c], C[a], C[d], C[c]); } else { if (j) this.uc(K[a], K[b], K[c], N[a], N[b], N[c], C[a], C[b], C[c]); this.uc(K[b], K[d], K[c], N[b], N[d], N[c], C[b], C[d], C[c]); } }
    return f;
  }
  // dönük kutu (altı yok sayılır, zaten yığının içinde kalır)
  kutu(x, y, z, w, h, d, yon, yat, dev, r) {
    const cy = Math.cos(yon), sy = Math.sin(yon), cx = Math.cos(yat), sx = Math.sin(yat), cz = Math.cos(dev), sz = Math.sin(dev), D = (a, b, c) => { const X = a * cz - b * sz, Y = a * sz + b * cz, Y2 = Y * cx - c * sx, Z2 = Y * sx + c * cx; return [X * cy + Z2 * sy, Y2, -X * sy + Z2 * cy]; };
    const U = D(1, 0, 0), V = D(0, 1, 0), W = D(0, 0, 1), P = (a, b, c) => [0, 1, 2].map((i) => [x, y, z][i] + (U[i] * a * w + V[i] * b * h + W[i] * c * d) / 2), eksi = (v) => v.map((q) => -q);
    for (const [N, a, b, c, e] of [[V, [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [eksi(V), [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [W, [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [eksi(W), [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [U, [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]], [eksi(U), [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]]]) { if (N[1] < -0.55) continue; const A = P(...a), B = P(...b), C = P(...c), E = P(...e), k = N[1] > 0.5 ? 1.05 : 0.92, q = r.map((v) => v * k); this.uc(A, B, C, N, N, N, q); this.uc(A, C, E, N, N, N, q); }
  }
  // kümenin üstüne ve dibine saçılmış parçalar: [en, boy, derinlik] aralığı ve renkler
  parcala(f, R, say, b0, b1, renkler, dis = 1.12, x0 = 0, z0 = 0) { for (let i = 0; i < say; i++) { const a = this.r() * 6.283, q = Math.sqrt(this.r()) * R * dis, x = x0 + Math.cos(a) * q, z = z0 + Math.sin(a) * q, w = b0 + this.r() * (b1 - b0), h = w * (0.3 + this.r() * 0.35), d = w * (0.5 + this.r() * 0.45), r = lin(renkler[Math.floor(this.r() * renkler.length)]), k = 0.88 + this.r() * 0.24; this.kutu(x, Math.max(0.01, f(x, z)) + h * 0.16, z, w, h, d, this.r() * 6.283, (this.r() - 0.5) * 1.1, (this.r() - 0.5) * 1.1, r.map((v) => v * k)); } }
  bitir() { return { p: new Float32Array(this.p), n: new Float32Array(this.n), c: new Float32Array(this.c) }; }
}
const SIVA = ['#c9c5ba', '#b7b2a7', '#a5a096', '#d6d3ca', '#9c968a'], TUGLA = ['#a5593f', '#b36a4c', '#8f4a36', '#b7b2a7', '#c9c5ba'], TAS = ['#8f897d', '#a09a8c', '#7d776c', '#b0a998'];
const l = (h) => h.map(lin), torba = (y, x, z, R, r, n, m) => { const K = []; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, u = (j / m) * Math.PI, q = Math.sin(u) * R * (0.9 + 0.2 * karma(i * 7 + j, y.t)), b = j === m ? 0 : R * (0.62 - 0.62 * Math.cos(Math.PI - u)) * (j > m - 2 ? 1.12 : 1); K.push([x + Math.cos(a) * q, b, z + Math.sin(a) * q]); } // büzgülü ağız üstte
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = K[j * n + i], b = K[j * n + ((i + 1) % n)], c = K[(j + 1) * n + i], d = K[(j + 1) * n + ((i + 1) % n)], N = (p) => { const v = [p[0] - x, p[1] - R * 0.5, p[2] - z], q = Math.hypot(...v) || 1; return v.map((w) => w / q); }; y.uc(a, b, c, N(a), N(b), N(c), r); y.uc(b, d, c, N(b), N(d), N(c), r); } };
export const YIGIN = { // hw, hd: yarı en ve derinlik; kati: içinden geçilmez
  moloz: { hw: 1.5, hd: 1.35, kati: 1, ciz: (y, s) => { const f = y.kume(1.35, 0.72, l(['#aca69a', '#b9b3a7', '#9b9588']), s ? 9 : 16, s ? 2 : 4); y.parcala(f, 1.35, s ? 10 : 40, 0.12, 0.42, SIVA); if (!s) for (let i = 0; i < 3; i++) y.kutu(-0.4 + i * 0.45, 0.62 + i * 0.05, -0.2 + i * 0.25, 1.1 + y.r() * 0.5, 0.018, 0.018, y.r() * 3, 0.1, 0.35 - y.r() * 0.8, lin('#6b4a38')); } }, // beton ve sıva kırığı, inşaat demiri
  molozTugla: { hw: 1.35, hd: 1.15, kati: 1, ciz: (y, s) => { const f = y.kume(1.15, 0.58, l(['#a2826c', '#b0a594', '#98755f']), s ? 9 : 15, s ? 2 : 4); y.parcala(f, 1.15, s ? 11 : 40, 0.1, 0.3, TUGLA); y.kutu(0.25, 0.5, 0.1, 1.7, 0.04, 0.16, 0.5, 0.06, 0.24, lin('#8a6b4a')); if (!s) y.kutu(-0.35, 0.42, 0.3, 1.2, 0.035, 0.12, 2.1, -0.1, 0.3, lin('#94775a')); } }, // tuğla kırığı, kalas
  toprakYigin: { hw: 1.8, hd: 1.55, kati: 1, ciz: (y, s) => { const R = l(['#8d7a62', '#9a876c', '#7f6d57']), f = y.kume(1.45, 0.86, R, s ? 10 : 18, s ? 2 : 5, { x0: -0.25 }), g = y.kume(0.95, 0.5, R, s ? 7 : 12, s ? 2 : 3, { x0: 0.85, z0: 0.35 }); y.parcala((a, b) => Math.max(f(a, b), g(a, b)), 1.5, s ? 5 : 20, 0.07, 0.24, TAS, 1.15); } }, // hafriyat
  cakilYigin: { hw: 1.3, hd: 1.25, kati: 1, ciz: (y, s) => { const f = y.kume(1.2, 0.68, l(['#8f8d88', '#9f9d97', '#84827d', '#a9a69e']), s ? 10 : 20, s ? 2 : 5, { basik: 1.25, puru: 0.1 }); y.parcala(f, 1.2, s ? 4 : 26, 0.04, 0.1, ['#8d8a84', '#a7a49c', '#77746e'], 1.25); } },
  torbalar: { hw: 0.62, hd: 0.38, ciz: (y, s) => { for (const [x, z, R, r] of [[-0.32, 0, 0.29, '#1e2023'], [0.14, 0.05, 0.33, '#23272c'], [0.42, -0.08, 0.22, '#3f6a96']]) torba(y, x, z, R, lin(r), s ? 6 : 9, s ? 4 : 6); if (!s) y.kutu(-0.02, 0.09, 0.3, 0.3, 0.18, 0.22, 0.4, 0, 0, lin('#a98a62')); } },
  taslar: { hw: 0.8, hd: 0.42, ciz: (y, s) => { for (let i = 0; i < (s ? 4 : 7); i++) { const w = 0.22 + y.r() * 0.24, r = lin(TAS[i % 4]); y.kutu(-0.6 + i * (s ? 0.38 : 0.2), w * 0.28, (y.r() - 0.5) * 0.4, w, w * 0.7, w * 0.85, y.r() * 6, 0.25, 0.2, r); } } },
};
const olcu = (t) => YIGIN[t] ?? ESYA[t], bicim = (t, sade) => { if (ESYA[t]) return esyaBicimi(t, sade); const y = new Yigin([...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)); YIGIN[t].ciz(y, sade); return y.bitir(); };

// ================= yerleşim =================
// arsa: duvarsız, binasız açıklık (yolun kenarından en az 5 m boş) · duvar: bahçe duvarının dibi. [eşya, pay]
const ARSA = [['moloz', 0.27], ['molozTugla', 0.41], ['toprakYigin', 0.57], ['cakilYigin', 0.66], ['kum', 0.77], ['taslar', 0.86], ['briket', 0.94], ['branda', 1]];
const DUVAR = [['odunKisa', 0.24], ['tezek', 0.33], ['taslar', 0.44], ['varil', 0.54], ['torbalar', 0.66], ['briket', 0.74], ['kum', 0.8], ['lastik', 0.87], ['komur', 0.93], ['molozTugla', 1]];
const sec = (L, u) => L.find((q) => u < q[1])[0];

export function sokakYasamKur(sehir, zemin, { yd, dizin, duvar = null, malzeme, mobil = false, bos = () => false } = {}) {
  const etek = zemin.etek; if (!ESYA || !etek || !yd || !dizin) return null;
  const yollar = sehir.yollar.filter((y) => y.etek && y.s !== 'ana' && y.p?.length >= 4), sira = new Map(), an = (a, b) => (a + 4096) * 8192 + b + 4096; if (!yollar.length) return null;
  yollar.forEach((y, no) => { const p = y.p; for (let i = 2; i < p.length; i += 2) for (let a = Math.floor(Math.min(p[i - 2], p[i]) / T); a <= Math.floor(Math.max(p[i - 2], p[i]) / T); a++) for (let b = Math.floor(Math.min(p[i - 1], p[i + 1]) / T); b <= Math.floor(Math.max(p[i - 1], p[i + 1]) / T); b++) { const k = an(a, b), L = sira.get(k); if (L) L.push(no, i); else sira.set(k, [no, i]); } });
  const duvarKaro = new Map((duvar?.ag.children ?? []).map((k) => [k.k, k])); // bahce-duvar.js karoları; q: parça kayıtları (0. sayı 1 ise bahçe kapısı)
  const kapilar = (x, z) => { const L = []; for (const a of new Set([Math.floor((x - 5) / 256), Math.floor((x + 5) / 256)])) for (const b of new Set([Math.floor((z - 5) / 256), Math.floor((z + 5) / 256)])) { const K = duvarKaro.get(a * 65536 + b); if (!K) continue; if (!K.q) return null; for (let i = 0; i < K.q.length; i += 12) if (K.q[i] === 1) L.push([K.q[i + 1], K.q[i + 2], K.q[i + 3], K.q[i + 4]]); } return L; };
  const parcaya = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, u = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * u - x, az + dz * u - z); };
  const isYeri = () => { let L = []; try { L = zemin.isYerleri?.() ?? globalThis.__isNoktalari?.noktalar?.() ?? []; } catch { /* yok */ } return L; };
  const bosMu = (x, z, r) => { for (let i = 0; i < 9; i++) { const a = i * 0.785, q = i === 8 ? 0 : r, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (dizin.icinde(X, Z) || yd.mesafe(X, Z) < 0.5 || zemin.engelMi?.(X, Z) || bos(X, Z)) return false; } return true; };
  const kosesi = (x, z, yon, hw, hd) => { const c = Math.cos(yon), s = Math.sin(yon); for (let i = 0; i < 9; i++) { const a = ((i % 3) - 1) * hw, d = (Math.floor(i / 3) - 1) * hd, X = x + a * c + d * s, Z = z - a * s + d * c; if (dizin.icinde(X, Z) || yd.mesafe(X, Z) < -0.02) return true; } return false; }; // köşesi binada ya da yolda
  const karolar = new Map(); let toplam = 0;
  function hesapla(ti, tj) { // bir karonun eşyası; duvarı daha kesilmemiş karo bekler (undefined)
    const k0 = an(ti, tj), S = sira.get(k0), R = [], kp = kapilar((ti + 0.5) * T, (tj + 0.5) * T); if (!S) { karolar.set(k0, R); return R; } if (!kp) return undefined;
    const is = isYeri(), dolu = [];
    for (let q = 0; q < S.length; q += 2) {
      const y = yollar[S[q]], i = S[q + 1], p = y.p, dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = Math.hypot(dx, dz); if (L < 1) continue; let s0 = 0; for (let m = 2; m < i; m += 2) s0 += Math.hypot(p[m] - p[m - 2], p[m + 1] - p[m - 1]);
      const tx = dx / L, tz = dz / L, w = y.g / 2, no = Math.imul(Math.round(p[0] * 3) ^ Math.imul(Math.round(p[1] * 3), 7919), 31);
      for (const yan of [1, -1]) for (let n = Math.ceil(s0 / ARA); n * ARA < s0 + L; n++) {
        const t0 = no + n * 2 + (yan > 0 ? 0 : 1), u = n * ARA - s0 + (karma(t0, 1) - 0.5) * 12; if (u < 5 || u > L - 5 || karma(t0, 2) > (y.s === 'toprak' ? 0.4 : 0.52)) continue;
        const nx = -tz * yan, nz = tx * yan, kx = p[i - 2] + tx * u + nx * w, kz = p[i - 1] + tz * u + nz * w; if (Math.floor(kx / T) !== ti || Math.floor(kz / T) !== tj || (kx > BOS[0] && kx < BOS[2] && kz > BOS[1] && kz < BOS[3]) || bos(kx + nx * 2, kz + nz * 2)) continue;
        const [en, tur] = etek.engel(kx, kz, nx, nz); let e = null;
        if (tur === 1) { if (en < 0.78) continue; const t = sec(DUVAR, karma(t0, 3)), O = olcu(t), b = Math.min(1, (en - 0.22) / (2 * O.hd)); if (b < (t === 'odunKisa' || t === 'briket' || t === 'varil' ? 0.98 : 0.62)) continue; // duvar dibi: ön yüzü yolun dışında
          const d = en - 0.13 - O.hd * b; e = { t, d, b, yon: Math.atan2(-nx, -nz) + (karma(t0, 4) - 0.5) * 0.16 }; if (kp.some((g) => parcaya(kx + nx * en, kz + nz * en, g) < O.hw * b + 1)) continue;
        } else if (!tur) { let D = 3; for (; D < 9; D += 0.75) if (dizin.icinde(kx + nx * D, kz + nz * D) || zemin.engelMi?.(kx + nx * D, kz + nz * D) || yd.mesafe(kx + nx * D, kz + nz * D) < 0.5) break; if (D < 5.2 || karma(t0, 5) > 0.72) continue; const t = sec(ARSA, karma(t0, 3)), O = olcu(t), b = 0.72 + karma(t0, 6) * 0.5, r = Math.max(O.hw, O.hd) * b, d = Math.min(D - r - 0.5, 1.1 + r + karma(t0, 7) * 1.8); if (d - r < 0.75) continue; e = { t, d, b, yon: karma(t0, 4) * 6.283, arsa: true }; }
        if (!e) continue; const O = olcu(e.t), x = kx + nx * e.d, z = kz + nz * e.d, r = Math.hypot(O.hw, O.hd) * e.b;
        if (e.arsa ? !bosMu(x, z, r + 0.25) || dizin.enYakinKenar(x, z, r + 1.6) : yd.mesafe(x, z) < O.hd * e.b * 0.9 || kosesi(x, z, e.yon, O.hw * e.b, O.hd * e.b) || [-1, 0, 1].some((a) => zemin.inceMi?.(x + tx * a * O.hw * e.b, z + tz * a * O.hw * e.b))) continue;
        if (is.some((j) => Math.hypot(j.x - x, j.z - z) < r + 5) || dolu.some((j) => Math.hypot(j[0] - x, j[1] - z) < r + j[2] + 0.4)) continue;
        const c = Math.cos(e.yon), s = Math.sin(e.yon), f = (a, b) => etek.tabanY(x + a * c + b * s, z - a * s + b * c), a0 = f(-O.hw * e.b, 0), a1 = f(O.hw * e.b, 0), b0 = f(0, -O.hd * e.b), b1 = f(0, O.hd * e.b), sx = (a1 - a0) / (2 * O.hw * e.b), sz = (b1 - b0) / (2 * O.hd * e.b); if (Math.abs(sx) > 0.3 || Math.abs(sz) > 0.42) continue;
        dolu.push([x, z, r]); R.push({ t: e.t, x, z, y: (a0 + a1 + b0 + b1) / 4 - 0.02, yon: e.yon, sx, sz, olcek: [e.b, e.b * (0.86 + karma(t0, 8) * 0.28), e.b], q: { hw: O.hw * e.b, hd: O.hd * e.b } });
      }
    }
    toplam += R.length; karolar.set(k0, R); const kutu = R.filter((e) => olcu(e.t).kati).map((e) => [e.x, e.z, e.yon, e.q.hw * 0.8, e.q.hd * 0.8]); if (kutu.length) inceEngelEkle(zemin, { kutu }); return R;
  }

  // ---- çizim: sabit havuz, kameranın çevresindeki eşya ----
  const R = mobil ? 48 : 130, YAKIN = mobil ? 0 : 34, EN = mobil ? 44 : 220, turler = [...new Set([...ARSA, ...DUVAR].map((q) => q[0]))], geo = [], kimlik = {}; let kose = 0;
  for (const t of turler) for (const s of mobil ? [1] : [0, 1]) { const b = bicim(t, !!s), g = new THREE.BufferGeometry(), n = b.p.length / 3; g.setAttribute('position', new THREE.BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(b.n, 3)); g.setAttribute('color', new THREE.BufferAttribute(b.c, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); geo.push([t, s, g]); kose += n; }
  const ag = new THREE.BatchedMesh(EN, kose, 0, malzeme); Object.assign(ag, { name: 'sokak_yasam', castShadow: !mobil, receiveShadow: true, frustumCulled: false, sortObjects: false }); const ucgen = {};
  for (const [t, s, g] of geo) { (kimlik[t] ??= [])[s] = ag.addGeometry(g); ucgen[t + s] = g.attributes.position.count / 3; g.dispose(); } for (const t of turler) kimlik[t][0] ??= kimlik[t][1];
  for (let i = 0; i < EN; i++) { ag.addInstance(kimlik.taslar[1]); ag.setVisibleAt(i, false); }
  const M = new THREE.Matrix4(); let cizilen = [];
  class Yasam extends THREE.LOD { // çizici her karede update çağırır (bahce-duvar.js gibi)
    constructor() { super(); this.name = 'sokak_yasami'; this.add(ag); this.x = this.z = 1e9; this.eksik = []; this.kirli = false; this.say = 0; }
    update(kamera) {
      const e = kamera.matrixWorld.elements, x = e[12], z = e[14]; if (++this.say < 30) return; // duvarlar ve engeller yerleşsin
      if ((x - this.x) ** 2 + (z - this.z) ** 2 > 36) { this.x = x; this.z = z; this.kirli = true; this.eksik = []; const g = Math.ceil(R / T), a0 = Math.floor(x / T), b0 = Math.floor(z / T); for (let a = a0 - g; a <= a0 + g; a++) for (let b = b0 - g; b <= b0 + g; b++) if (!karolar.has(an(a, b))) this.eksik.push([Math.hypot((a + 0.5) * T - x, (b + 0.5) * T - z), a, b]); this.eksik.sort((p, q) => q[0] - p[0]); }
      if (this.eksik.length) { const q = this.eksik.pop(); if (hesapla(q[1], q[2]) === undefined) this.eksik.unshift(q); else this.kirli = true; } // karede bir karo
      if (this.kirli && (!this.eksik.length || this.say % 12 === 0)) this.diz();
    }
    diz() {
      this.kirli = false; const L = [], g = Math.ceil(R / T), a0 = Math.floor(this.x / T), b0 = Math.floor(this.z / T); for (let a = a0 - g; a <= a0 + g; a++) for (let b = b0 - g; b <= b0 + g; b++) for (const q of karolar.get(an(a, b)) ?? []) { const d = Math.hypot(q.x - this.x, q.z - this.z); if (d < R) L.push([d, q]); }
      if (L.length > EN) { L.sort((p, q) => p[0] - q[0]); L.length = EN; } L.forEach(([d, q], i) => { ag.setGeometryIdAt(i, kimlik[q.t][d < YAKIN ? 0 : 1]); ag.setMatrixAt(i, oturt(q, zemin, M)); ag.setVisibleAt(i, true); }); for (let i = L.length; i < cizilen.length; i++) ag.setVisibleAt(i, false); cizilen = L;
    }
  }
  const kok = new Yasam();
  return { ag: kok, sayi: () => ({ esya: toplam, karo: karolar.size, cizilen: cizilen.length, ucgen: cizilen.reduce((a, [d, q]) => a + (ucgen[q.t + (d < YAKIN ? 0 : 1)] ?? ucgen[q.t + '1']), 0) }), hepsi: () => { duvar?.hepsi?.(); for (const k of sira.keys()) { const a = Math.floor(k / 8192) - 4096, b = (k % 8192) - 4096; if (!karolar.has(k)) hesapla(a, b); } return [...karolar.values()].flat(); } };
}
