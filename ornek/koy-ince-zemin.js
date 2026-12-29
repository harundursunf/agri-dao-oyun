// Köyün ince zemini: 20 m'lik karo ağının tutamadığı dere yatağı ve yarlar.
//   Esnemez elle okundu: veri/koy/zemin.json (araclar/koy-zemin-yaz.mjs). Öbür köylerin yatakları: veri/<ilçe>/koy/dere.json (araclar/koy-zemin-uret.mjs).
// Yalnız yatağın ve yarın değdiği 20 m'lik gözler N×N küçük göze bölünür (masaüstü 2 m, telefon 4 m), ötekiler aynen kalır. Küçük gözün köşegeni
// Izgara.yukseklik ile aynı yönde, adımı 20'yi tam böler: köy örtüleri (koy-zemin.js ortuKafes) araziyle üst üste oturur.
// İnce gözün kaba komşuya bakan kenarında fark 0'dır (çatlak olmaz). Yolun, banketin ve evin altı oyulmaz: yatak yolda dolgunun altından (menfez) geçer.
// Hangi gözün ince olduğu kurulumda bulunur (ucuz); gözün yükseklikleri ilk sorulduğunda ya da karosu yüklenmeden önce (hazirla) hesaplanır.
//   await inceZeminKur({ karolar, tanim, dereler, evler, yolSeg(x0, z0, x1, z1) → [[ax, az, bx, bz, yarı en]], koyler, mobil, nefes })   karonun yukseklik'i değişir
//     → { say, N, yarlar, adim, inceMi(x0, z0, x1, z1), hazirla(karo, ms) → bitti mi, derin(x, z) (oyulan metre), kayalar(x, z, R), dolgu (yol kenarından dolgu eteğinin ortasına, m) }
//   dereAc(dosya): dere.json'daki sıkı yazılmış dereleri açar · osmKes(dereler, acilan): oyulan parçaları haritadaki derelerden çıkarır
//   inceAgEkle(karo, g): araziOlustur'un ağını (renklendirildikten sonra) ince gözlerle yeniden kurar, yeni BufferGeometry döner
import * as THREE from './lib/three.module.js';

const sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rast = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const gur = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = yum(0, 1, x - i), v = yum(0, 1, z - j); return (rast(i, j) * (1 - u) + rast(i + 1, j) * u) * (1 - v) + (rast(i, j + 1) * (1 - u) + rast(i + 1, j + 1) * u) * v; };
const YOL_GECIS = 2.4, EV_GECIS = 2.6, G = 20; // yolun (evin) payından sonra bu kadar yolda yatağa iner
const gozNo = (i, j) => (i + 8192) * 16384 + (j + 8192);
// Kaya yarının gücü (0..1), b: yar boyunca metre (seyrek: basamak kesik kesik, uzun duvar gibi gitmez). 1: dik kaya yüzü (koy-kaya.js çizer); 0: kaya toprağa gömülü, zemin yayvan iner, oradan geçilir
export const yarGuc = (y, b) => { const p = 0.03 * Math.max(y.h, 6 - y.h) - (y.seyrek ? 0.115 : 0); return yum(0.42 - p, 0.56 - p, gur(b * 0.05 + y.h * 31.7, y.n[0][0] * 0.37) * 0.68 + gur(b * 0.17 + y.n[0][1] * 0.11, y.h * 5.3) * 0.32); };

export function dereAc(dosya) {
  return (dosya?.dereler ?? []).map((d) => { const n = [], k = []; let x = 0, z = 0, y = 0; for (let i = 0; i < d.p.length; i += 3) { x += d.p[i]; z += d.p[i + 1]; y += d.p[i + 2]; n.push([x / 10, z / 10]); k.push([y / 10, d.b, d.y]); } return { tur: d.t ?? 'stream', ince: true, gen: d.g, kuru: !!d.k, osm: d.o ?? null, n, k }; });
}
export function osmKes(dereler, acilan) {
  const kes = new Map(); for (const { osm } of acilan) if (osm) { if (!kes.has(osm[0])) kes.set(osm[0], []); kes.get(osm[0]).push([osm[1], osm[2]]); } if (!kes.size) return dereler;
  const r = []; dereler.forEach((d, no) => { const K = kes.get(no); if (!K) { r.push(d); return; } K.sort((a, b) => a[0] - b[0]);
    const S = [0]; for (let i = 1; i < d.n.length; i++) S.push(S[i - 1] + Math.hypot(d.n[i][0] - d.n[i - 1][0], d.n[i][1] - d.n[i - 1][1])); const T = S.at(-1);
    const nokta = (h) => { let i = 1; while (i < S.length - 1 && S[i] < h) i++; const t = sik((h - S[i - 1]) / (S[i] - S[i - 1] || 1), 0, 1); return [d.n[i - 1][0] + (d.n[i][0] - d.n[i - 1][0]) * t, d.n[i - 1][1] + (d.n[i][1] - d.n[i - 1][1]) * t]; };
    let b = 0; for (const [p, q] of [...K, [T, T]]) { if (p - b > 3) r.push({ ...d, n: [nokta(b), ...d.n.filter((_, i) => S[i] > b + 0.05 && S[i] < p - 0.05), nokta(p)] }); b = Math.max(b, q); } });
  return r;
}

export async function inceZeminKur({ karolar, tanim = [], dereler = [], evler, yolSeg, koyler = [], mobil, nefes = null, butunGoz = false }) { // nefes: iş karelere bölünür (telefonda açılış takılmasın)
  let sonNefes = performance.now(); const ara = async () => { if (nefes && performance.now() - sonNefes > 6) { await nefes(); sonNefes = performance.now(); } };
  const N = mobil ? 5 : 10, M = N + 1, YOL_PAY = 1.3 + 1.2 * (20 / N), EV_PAY = 0.4 + 0.65 * (20 / N), YR = YOL_PAY + YOL_GECIS, ER = EV_PAY + EV_GECIS; // yol kenarından bu kadar öteye dek zemin oyulmaz (banket + bir küçük göz: gözün eğimi bankete taşmasın)
  // çizgilerin değdiği gözler: s = etkileyen parçalar, ince = bölünecek mi
  const gozler = new Map(), butun = [...tanim.flatMap((t) => t.dereler), ...dereler], yarlar = tanim.flatMap((t) => t.yarlar);
  const kareUz = (s, x0, z0) => { // parça ile 20 m'lik kare arasındaki uzaklık (kesişiyorsa 0)
    let t0 = 0, t1 = 1; const dx = s.bx - s.ax, dz = s.bz - s.az; let kes = true; for (const [p, q] of [[-dx, s.ax - x0], [dx, x0 + G - s.ax], [-dz, s.az - z0], [dz, z0 + G - s.az]]) { if (Math.abs(p) < 1e-9) { if (q < 0) kes = false; } else { const r = q / p; if (p < 0) t0 = Math.max(t0, r); else t1 = Math.min(t1, r); } } if (kes && t0 <= t1) return 0;
    let e = Infinity; for (const [x, z] of [[s.ax, s.az], [s.bx, s.bz]]) e = Math.min(e, Math.hypot(Math.max(x0 - x, 0, x - x0 - G), Math.max(z0 - z, 0, z - z0 - G)));
    const L2 = dx * dx + dz * dz || 1; for (const [x, z] of [[x0, z0], [x0 + G, z0], [x0, z0 + G], [x0 + G, z0 + G]]) { const t = sik(((x - s.ax) * dx + (z - s.az) * dz) / L2, 0, 1); e = Math.min(e, Math.hypot(s.ax + dx * t - x, s.az + dz * t - z)); } return e; };
  const ekle = (s, R, dar) => { for (let i = Math.floor((Math.min(s.ax, s.bx) - R) / G); i <= Math.floor((Math.max(s.ax, s.bx) + R) / G); i++) for (let j = Math.floor((Math.min(s.az, s.bz) - R) / G); j <= Math.floor((Math.max(s.az, s.bz) + R) / G); j++) { const u = kareUz(s, i * G, j * G); if (u > R) continue; const k = gozNo(i, j); let g = gozler.get(k); if (!g) gozler.set(k, (g = { i, j, s: [], ince: false })); g.s.push(s); if (u < dar || butunGoz) g.ince = true; // butunGoz: yalnız deneme betiği
    } };
  // telefonda küçük göz 4 m: tabanın yarı eni 2 m'den azsa köşeler tabana denk gelmez, dere yer yer tümseklenirdi
  const genis = (k) => (mobil && k[1] < 2.2 ? [k[0], 2.2, k[2]] : k);
  for (const d of butun) { await ara(); for (let i = 1; i < d.n.length; i++) { const [ax, az] = d.n[i - 1], [bx, bz] = d.n[i], a = genis(d.k[i - 1]), b = genis(d.k[i]), tb = Math.max(a[1], b[1]), ym = Math.max(a[2], b[2]); ekle({ d, a, b, ax, az, bx, bz }, tb * 1.22 + ym * 1.45, tb * 1.05 + ym); } }
  for (const y of yarlar) { let s = 0; const P = []; for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); P.push({ y, ax, az, bx, bz, s, L }); s += L; } for (const p of P) { p.boy = s; ekle(p, y.r, y.r * 0.8); } }
  const varMi = (i, j) => gozler.get(gozNo(i, j))?.ince === true;
  // evler ve yollar gözün listesine; ev: kutusunun değdiği gözler
  let n0 = 0; for (const p of evler) { if (!(++n0 & 255)) await ara(); let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    for (let i = Math.floor((x0 - ER) / G); i <= Math.floor((x1 + ER) / G); i++) for (let j = Math.floor((z0 - ER) / G); j <= Math.floor((z1 + ER) / G); j++) { const g = gozler.get(gozNo(i, j)); if (g) (g.ev ??= []).push(p); } }
  const yolAl = (g) => (g.yol ??= yolSeg(g.i * G - YR, g.j * G - YR, (g.i + 1) * G + YR, (g.j + 1) * G + YR));
  const evUzak = (L, x, z) => { let e = 1e9; for (const p of L) { let ic = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0], az = p[j][1], bx = p[i][0], bz = p[i][1], dx = bx - ax, dz = bz - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = Math.hypot(x - ax - dx * t, z - az - dz * t); if (u < e) e = u; if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) ic = !ic; }
    if (ic) return 0; } return e; };
  const maskeG = (g, x, z) => { let e = YR; for (const [ax, az, bx, bz, w] of yolAl(g)) { const dx = bx - ax, dz = bz - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = Math.hypot(x - ax - dx * t, z - az - dz * t) - w; if (u < e) e = u; } const y = yum(YOL_PAY, YR, e); return y && g.ev ? y * yum(EV_PAY, ER, evUzak(g.ev, x, z)) : y; };
  // tabandan (20 m'lik ağ) fark: y0 o noktanın eski yüksekliği. cins: 0 düz, 1 yatağın tabanı, 2 toprak yamaç, 3 bazalt yar, 4 kuru yatağın tabanı
  let cins = 0, curuf = -1; const enC = [], enU = [], enT = [], enS = [];
  const farkHam = (L, x, z, y0) => {
    let m = 0; cins = 0; curuf = -1; // curuf: bazaltın dibindeki koyu toprağın payı (-1: kaya yarı değil)
    for (const s of L) { const dx = s.bx - s.ax, dz = s.bz - s.az, t = sik(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t), c = s.d ?? s.y; let q = 0; while (q < m && enC[q] !== c) q++; if (q === m) { m++; enC[q] = c; enU[q] = Infinity; } if (u < enU[q]) { enU[q] = u; enT[q] = t; enS[q] = s; } }
    let y = y0;
    for (let q = 0; q < m; q++) { const s = enS[q]; if (!s.y) continue; const { h, r, y: alcak } = s.y, u = enU[q]; if (u >= r) continue;
      const b = s.s + s.L * enT[q], uc = yum(0, 22, b) * yum(0, 22, s.boy - b) * (0.72 + 0.5 * gur(b / 9, h * 3.7)), yan = (s.bx - s.ax) * (z - s.az) - (s.bz - s.az) * (x - s.ax); if (uc <= 0) continue;
      // çizgi düz değil: 6 ve 2,5 m'lik girinti çıkıntı; kayada yalnız geniş dalga, ince girintiyi kaya yüzü verir (koy-kaya.js). Dik yüz ~2 m enli
      const guc = s.y.kaya ? yarGuc(s.y, b) : 1, im = u * (yan * alcak > 0 ? -1 : 1) + (s.y.kaya ? (gur(x / 13, z / 13) - 0.5) * 3.4 : (gur(x / 6, z / 6) - 0.5) * 3 + (gur(x / 2.5, z / 2.5) - 0.5) * 1.2), f = Math.max(0, 1 - Math.abs(im) / r) ** 2;
      y += h * 0.5 * uc * f * sik(im / (1.1 + 4.4 * (1 - guc)), -1, 1); if (Math.abs(im) < 2.4 && uc > 0.3 && (cins = 2) && s.y.kaya && guc > 0.5 && s.y.curuf !== 0) cins = 3;
      if (s.y.kaya && s.y.curuf !== 0) curuf = Math.max(curuf, 0, uc * yum(10, 2.5, -im) * yum(-2.5, 0.5, -im) * Math.min(1, 0.45 + h / 9) * (0.55 + 0.6 * gur(x / 6 + 3, z / 6))); }
    const y1 = y;
    for (let q = 0; q < m; q++) { const s = enS[q]; if (!s.d) continue; const u = enU[q], t = enT[q], { a, b } = s, tm = a[1] + (b[1] - a[1]) * t, yem = a[2] + (b[2] - a[2]) * t; if (u >= tm * 1.22 + yem * 1.45) continue;
      const kot = a[0] + (b[0] - a[0]) * t, tb = tm * (0.92 + 0.3 * gur(x / 9, z / 9)), ym = yem * (1.05 + 0.4 * gur(x / 7 + 40, z / 7)); if (u >= tb + ym) continue;
      const g = sik((u - tb) / ym, 0, 1), hedef = kot + (g ? 0 : 0.16 * (u / tb) ** 2) + Math.max(0, y1 - kot) * (1 - (1 - g) ** 1.12); // taban ortaya doğru hafif çukur; yamaç dipte biraz dik, üstte yayvan; daha dik olunca (üs 1,35, en 0,7–1,4) araba yatakta hapis kalıyordu (koy-ince-surus.mjs)
      if (hedef < y) { y = hedef; cins = g < 0.12 ? (s.d.kuru ? 4 : 1) : 2; } }
    return y - y0;
  };
  // gözün yükseklikleri: kaba komşuya bakan kenar ve köşe eski yüksekliğinde kalır
  const hesapla = (o) => {
    const { t, g } = o, { i, j } = g, taban = Object.getPrototypeOf(t).yukseklik, B = varMi(i - 1, j), D = varMi(i + 1, j), K = varMi(i, j - 1), S = varMi(i, j + 1), KB = varMi(i - 1, j - 1), KD = varMi(i + 1, j - 1), GB = varMi(i - 1, j + 1), GD = varMi(i + 1, j + 1), h = G / N, x0 = t.x0 + o.i * G, z0 = t.z0 + o.j * G;
    o.y = new Float32Array(M * M); o.d = new Float32Array(M * M); o.c = new Uint8Array(M * M);
    for (let q = 0; q < M; q++) for (let p = 0; p < M; p++) { const x = x0 + p * h, z = z0 + q * h, k = q * M + p, y = taban.call(t, x, z); o.y[k] = y;
      if ((!p && !B) || (p === N && !D) || (!q && !K) || (q === N && !S) || (!p && !q && !KB) || (p === N && !q && !KD) || (!p && q === N && !GB) || (p === N && q === N && !GD)) continue;
      const f = farkHam(g.s, x, z, y); if (!f) continue; const c = cins, cu = curuf, e = f * maskeG(g, x, z); if (!e) continue; o.d[k] = e; o.c[k] = c; o.y[k] = y + e; if (cu >= 0 && c !== 1 && c !== 4) (o.k ??= new Float32Array(M * M).fill(-1))[k] = cu * Math.min(1, e / f); }
    g.yol = null;
  };
  const kom = (o, a, c) => { const q = gozler.get(gozNo(o.g.i + a, o.g.j + c))?.o; if (q && !q.y) hesapla(q); return q; }; // yandaki ince göz (başka karoda da olabilir)
  let say = 0, KN = 50; const kareKaro = new Map();
  for (const t of karolar) {
    const n = t.nx, gi0 = Math.round(t.x0 / G), gj0 = Math.round(t.z0 / G); t.goz = null; if (t.dx !== G) continue; await ara();
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const g = gozler.get(gozNo(gi0 + i, gj0 + j)); if (!g) continue;
      // çizgiye uzakça göz: yamacın ucu buraya taşıyorsa o da bölünür (bölünmezse komşunun kenarı 0'a çekilir, yamaçta basamak kalırdı)
      if (!g.ince) { const h = Object.getPrototypeOf(t).yukseklik; for (let q = 0; q <= 5 && !g.ince; q++) for (let p = 0; p <= 5; p++) { const x = t.x0 + i * G + p * 4, z = t.z0 + j * G + q * 4; if (Math.abs(farkHam(g.s, x, z, h.call(t, x, z))) > 0.05) { g.ince = true; break; } } if (!g.ince) continue; }
      g.o = { t, i, j, g, kom, inceMi: (a, c) => varMi(g.i + a, g.j + c), y: null, d: null, c: null, k: null }; (t.goz ??= new Map()).set(j * n + i, g.o); say++; }
    if (!t.goz) continue; kareKaro.set(gozNo(gi0, gj0), t); KN = n - 1; const taban = Object.getPrototypeOf(t).yukseklik; t.gozHazir = false;
    t.yukseklik = (x, z) => {
      const fx = sik((x - t.x0) / G, 0, n - 1.000001), fz = sik((z - t.z0) / G, 0, n - 1.000001), i = Math.floor(fx), j = Math.floor(fz), e = t.goz.get(j * n + i); if (!e) return taban.call(t, x, z); if (!e.y) hesapla(e);
      const u = Math.min((fx - i) * N, N - 1e-6), v = Math.min((fz - j) * N, N - 1e-6), p = Math.floor(u), q = Math.floor(v), s = u - p, w = v - q, k = q * M + p, h = e.y; // araziOlustur'la aynı köşegen
      return s + w <= 1 ? h[k] + (h[k + 1] - h[k]) * s + (h[k + M] - h[k]) * w : h[k + M + 1] + (h[k + M] - h[k + M + 1]) * (1 - s) + (h[k + 1] - h[k + M + 1]) * (1 - w);
    };
  }
  const hazirla = (t, ms = Infinity) => { if (!t.goz || t.gozHazir) return true; const b = performance.now(); for (const o of t.goz.values()) if (!o.y) { hesapla(o); if (performance.now() - b > ms) return false; } return (t.gozHazir = true); };

  // taşlar: yarın yüzünde iri bloklar, dibinde moloz, yatakta çakıl. [x, z, yarıçap, cins (0 yüz, 1 moloz, 2 çakıl)]; bir köyün çevresindekiler, köy kurulurken istenir
  const maske = (x, z) => { const g = gozler.get(gozNo(Math.floor(x / G), Math.floor(z / G))); if (!g) return 0; const m = maskeG(g, x, z); return m; };
  const kayalar = (mx, mz, R) => {
    const son = [], tas = (x, z, r, cins, en = 0.55) => { if (Math.hypot(x - mx, z - mz) < R && maske(x, z) > en) son.push([x, z, r, cins]); }, D2 = (q) => (q.x - mx) ** 2 + (q.z - mz) ** 2, komsu = koyler.filter((q) => { const d = D2(q); return d > 1 && d < (2 * R + 200) ** 2; });
    const benim = (x, z) => { const d = (x - mx) ** 2 + (z - mz) ** 2; return d < R * R && !komsu.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < d); }; // iki köyün ortasındaki yatağın taşını yakın olan köy koyar
    for (const y of yarlar) { if (y.kaya) continue; let boy = 0, s = 0; for (let i = 1; i < y.n.length; i++) boy += Math.hypot(y.n[i][0] - y.n[i - 1][0], y.n[i][1] - y.n[i - 1][1]);
      for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz * y.y, nz = tx * y.y, ad = mobil ? 3.2 : 1.35; // n: alçak yana
        for (let q = 0; q < L; q += ad) { const b = s + q, uc = yum(0, 18, b) * yum(0, 18, boy - b), x = ax + tx * q, z = az + tz * q; if (uc < 0.12) continue;
          const sira = y.kaya ? (mobil ? 2 : 2 + Math.round(y.h / 3)) : 1; for (let k = 0; k < sira; k++) { const a = rast(x + k * 3.1, z), o = -1.6 + (3.4 * (k + a)) / sira; if (y.kaya || a > 0.6) tas(x + nx * o + tx * (a - 0.5), z + nz * o + tz * (a - 0.5), (0.55 + 0.75 * rast(z, x + k)) * (0.5 + 0.5 * uc) * (mobil ? 1.5 : 1) * (0.7 + y.h * 0.06), 0); }
          for (let k = 0; k < (mobil ? 1 : 2); k++) { const a = rast(x, z + k * 7.7), o = 2.5 + 9 * a * a; if (rast(z + k, x) < (y.kaya ? 0.75 : 0.25) * uc) tas(x + nx * o, z + nz * o, 0.22 + 0.7 * rast(x + 9 * k, z) ** 2, 1); } }
        s += L; } }
    const SIK = mobil ? 0.3 : 1.1; // metre başına çakıl
    for (const d of butun) for (let i = 1; i < d.n.length; i++) { const [ax, az] = d.n[i - 1], [bx, bz] = d.n[i]; if (!benim((ax + bx) / 2, (az + bz) / 2)) continue; const L = Math.hypot(bx - ax, bz - az) || 1, adet = Math.floor(L * SIK * (d.kuru ? 1.7 : 1) + rast(bx, az));
      for (let q = 0; q < adet; q++) { const a = rast(ax + q, az), u = rast(az, ax + q * 2.3) * 2 - 1, w = d.k[i][1] * 1.25; tas(ax + (bx - ax) * a - ((bz - az) / L) * u * w, az + (bz - az) * a + ((bx - ax) / L) * u * w, (d.kuru ? 0.11 : 0.09) + (d.kuru ? 0.46 : 0.36) * rast(ax * 1.7 + q, az) ** 3, 2, 0.9); } }
    return son;
  };
  // x, z noktasında zemin ne kadar oyuldu (m, + aşağı)
  const derin = (x, z) => { const g = gozler.get(gozNo(Math.floor(x / G), Math.floor(z / G))); if (!g?.ince) return 0; const t = kareKaro.get(gozNo(Math.floor(g.i / KN) * KN, Math.floor(g.j / KN) * KN)); return t ? Object.getPrototypeOf(t).yukseklik.call(t, x, z) - t.yukseklik(x, z) : 0; };
  return { say, N, yarlar, kayalar, hazirla, derin, adim: 20 / N, dolgu: YOL_PAY + YOL_GECIS * 0.5, inceMi: (x0, z0, x1, z1) => { for (let a = Math.floor(x0 / G); a <= Math.floor(x1 / G); a++) for (let b = Math.floor(z0 / G); b <= Math.floor(z1 / G); b++) if (varMi(a, b)) return true; return false; } };
}

const R_TABAN = new THREE.Color('#6d6a43'), R_KURU = new THREE.Color('#a4977f'), R_YAMAC = new THREE.Color('#8b6f50'), R_YAMAC2 = new THREE.Color('#75593f'), R_BAZALT = new THREE.Color('#4d443d'), R_BAZALT2 = new THREE.Color('#6b5a4b');
export function inceAgEkle(t, g) {
  if (!t.goz?.size) return g;
  const n = t.nx, ad = Object.keys(g.attributes), eskiI = g.index.array, hN = g.attributes.position.count, M = Math.round(Math.sqrt(t.goz.values().next().value.y.length)), N = M - 1, h = G / N;
  let kenarli = 0; for (const o of t.goz.values()) kenarli += (o.j === 0) + (o.j === n - 2) + (o.i === 0) + (o.i === n - 2);
  const top = hN + t.goz.size * M * M + kenarli * M, A = {}, I = new Uint32Array(eskiI.length + t.goz.size * N * N * 6 + kenarli * N * 12); let sonNo = hN, iN = 0;
  for (const a of ad) { const { array, itemSize } = g.attributes[a]; A[a] = new Float32Array(top * itemSize); A[a].set(array); }
  const P = A.position, Nr = A.normal, C = A.color, E = A.ekiliM, Y = new Float32Array(top), YT = new Float32Array(top * 2), obur = ad.filter((a) => !['position', 'normal', 'color', 'ekiliM'].includes(a)).map((a) => [A[a], g.attributes[a].itemSize]), _r = new THREE.Color();
  // kaba gözler (ince olanlar hariç) ve kenar eteği (ince gözün üstündeki parça hariç: yatağın önünde duvar gibi duruyordu)
  const goz = (n - 1) * (n - 1) * 6; for (let q = 0; q < goz; q += 6) { const c = q / 6, i = c % (n - 1), j = (c - i) / (n - 1); if (t.goz.has(j * n + i)) continue; for (let e = 0; e < 6; e++) I[iN++] = eskiI[q + e]; }
  const kenarGoz = (k) => { const L = n - 1; return k < L ? k : k < 2 * L ? (k - L) * n + n - 2 : k < 3 * L ? (n - 2) * n + n - 2 - (k - 2 * L) : (n - 2 - (k - 3 * L)) * n; }; // araziHesap'taki kenar sırası: üst, sağ, alt, sol
  for (let q = goz, k = 0; q < eskiI.length; q += 12, k++) { if (t.goz.has(kenarGoz(k))) continue; for (let e = 0; e < 12; e++) I[iN++] = eskiI[q + e]; }
  let o, kB, kD, kK, kS, kose4; // işlenen göz, yanındaki ince gözler (yoksa undefined), köşegen komşuları ince mi
  const kose = (p, q, dus) => { // eski köşelerin aradeğeri + yeni yükseklik, eğim ve renk
    const k = q * M + p, s = p / N, w = q / N, a = o.j * n + o.i, alt = s + w <= 1, v0 = alt ? a : a + n + 1, v1 = alt ? a + 1 : a + n, v2 = alt ? a + n : a + 1, u0 = alt ? 1 - s - w : s + w - 1, u1 = alt ? s : 1 - s, u2 = alt ? w : 1 - w, al = (d, b, e) => d[v0 * b + e] * u0 + d[v1 * b + e] * u1 + d[v2 * b + e] * u2;
    // eğim: gözün kenarında komşu gözün noktasıyla (tek yandan alınınca ortak kenarda ışık kırılıyordu); komşu kabaysa orada fark 0
    const c = o.c[k], d = o.d, dx = ((p < N ? d[k + 1] : kD?.d[k - N + 1] ?? 0) - (p ? d[k - 1] : kB?.d[k + N - 1] ?? 0)) / (2 * h), dz = ((q < N ? d[k + M] : kS?.d[p + M] ?? 0) - (q ? d[k - M] : kK?.d[(N - 1) * M + p] ?? 0)) / (2 * h);
    const x = t.x0 + (o.i + s) * G, z = t.z0 + (o.j + w) * G, y = sonNo, y3 = y * 3; P[y3] = x; P[y3 + 1] = o.y[k] - dus; P[y3 + 2] = z;
    { const ny = Math.max(0.2, al(Nr, 3, 1)), nx = al(Nr, 3, 0) / ny - dx, nz = al(Nr, 3, 2) / ny - dz, l = Math.sqrt(nx * nx + 1 + nz * nz); Nr[y3] = nx / l; Nr[y3 + 1] = 1 / l; Nr[y3 + 2] = nz / l; }
    _r.setRGB(al(C, 3, 0), al(C, 3, 1), al(C, 3, 2)); let m = 1;
    if (d[k] || dx || dz) { const eg = Math.sqrt(dx * dx + dz * dz), r = gur(x / 3.1, z / 3.1), der = yum(0.1, 0.7, Math.abs(d[k]));
      if (c === 1 || c === 4) { _r.lerp(c === 4 ? R_KURU : R_TABAN, 0.75 * der); YT[y * 2] = c === 4 ? der : -der; } else if (c === 3) _r.lerp(r > 0.5 ? R_BAZALT : R_BAZALT2, 0.85 * der); if (c !== 1 && c !== 4 && c !== 3) { if (eg > 0.25) _r.lerp(r > 0.5 ? R_YAMAC : R_YAMAC2, 0.8 * yum(0.25, 0.7, eg)); if (!dus) YT[y * 2 + 1] = yum(0.16, 0.5, eg) * yum(0.06, 0.4, Math.abs(d[k])); }
      if (o.k && o.k[k] >= 0 && !dus) YT[y * 2 + 1] = -o.k[k]; // bazaltın dibi: cüruf toprağı
      m = 0.9 + 0.2 * rast(x, z); }
    if (dus) m *= 0.8; C[y3] = _r.r * m; C[y3 + 1] = _r.g * m; C[y3 + 2] = _r.b * m;
    if (E) E[y] = Math.abs(d[k]) > 0.05 ? 0 : al(E, 1, 0); // yatakta tarla şeridi olmaz
    // kaya kabartması sönsün mü (tarla-ortu.js yatakBagla): ince gözde 1, kaba komşuya bakan kenarda 0 (geçiş yumuşak), bazalt yüzde 0
    Y[y] = c === 3 || (!p && !kB) || (p === N && !kD) || (!q && !kK) || (q === N && !kS) || ((!p || p === N) && (!q || q === N) && !kose4[(q ? 2 : 0) + (p ? 1 : 0)]) ? 0 : 1;
    for (const [T, b] of obur) for (let v = 0; v < b; v++) T[y * b + v] = al(T, b, v);
    return sonNo++;
  };
  const etek = (b0, pq) => { let a = 0, a2 = 0; for (let k = 0; k < M; k++) { const [p, q] = pq(k), b = b0 + q * M + p, b2 = kose(p, q, 40); if (k) { I[iN++] = a; I[iN++] = a2; I[iN++] = b; I[iN++] = b; I[iN++] = a2; I[iN++] = b2; I[iN++] = a; I[iN++] = b; I[iN++] = a2; I[iN++] = b; I[iN++] = b2; I[iN++] = a2; } a = b; a2 = b2; } };
  for (o of t.goz.values()) {
    kB = o.kom(o, -1, 0); kD = o.kom(o, 1, 0); kK = o.kom(o, 0, -1); kS = o.kom(o, 0, 1); kose4 = [o.inceMi(-1, -1), o.inceMi(1, -1), o.inceMi(-1, 1), o.inceMi(1, 1)];
    const b0 = sonNo; for (let q = 0; q < M; q++) for (let p = 0; p < M; p++) kose(p, q, 0);
    for (let q = 0; q < N; q++) for (let p = 0; p < N; p++) { const a = b0 + q * M + p; I[iN++] = a; I[iN++] = a + M; I[iN++] = a + 1; I[iN++] = a + 1; I[iN++] = a + M; I[iN++] = a + M + 1; }
    if (o.j === 0) etek(b0, (k) => [k, 0]); if (o.j === n - 2) etek(b0, (k) => [k, N]); if (o.i === 0) etek(b0, (k) => [0, k]); if (o.i === n - 2) etek(b0, (k) => [N, k]);
  }
  const y = new THREE.BufferGeometry(); for (const a of ad) y.setAttribute(a, new THREE.BufferAttribute(A[a], g.attributes[a].itemSize)); y.setAttribute('yatakM', new THREE.BufferAttribute(Y, 1)); y.setAttribute('yatakT', new THREE.BufferAttribute(YT, 2)); // yatağın boyası (tarla-ortu.js YATAK_BOYA)
  y.setIndex(new THREE.BufferAttribute(I.slice(0, iN), 1)); y.computeBoundingSphere(); g.dispose(); return y;
}
