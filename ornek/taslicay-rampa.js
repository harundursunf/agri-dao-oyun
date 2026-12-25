// Taşlıçay kaldırımlarının iki yapı arasındaki dış kenarı: kaldırım araziden 0,6 m yüksek, evlerin önünde duvara kadar döşeli; aradaki boşlukta
// döşeme dik bir basamakla bitiyordu (yaya ve teker 0,6 m birden düşüyordu). Buraya 1,2 m'lik beton eğim konur. Eğimin biçimi tahmindir.
//   kaldirimRampa(zemin, sehir, dizin, malzeme, nokta) → { ag, kutular, sayi }: kutular taslicay-yuru.js cizilendeYuru içindir (çizilen eğimin üstünde yürünür).
//   nokta(t, x, y, z): çizici köşesi (renk ve doku kodu çağırandan gelir)
import * as THREE from './lib/three.module.js';
import { Toplayici } from './bina.js';

const ADIM = 1, EN = 1.2, YUK = 0.6, YAPI = 14; // iki ev arası 2 × YAPI'den genişse (kır, tarla kenarı) eğim konmaz
const KUTU = [-830, -1060, 500, 450]; // kasabanın kaldırımlı yeri (sokak.js: çarşı kutusu + 300 m ve bulvar)

export function kaldirimRampa(zemin, sehir, dizin, malzeme, nokta, mobil = false) {
  const ARA = mobil ? 5 : 3, t = new Toplayici(), kutular = [], cad = Math.max(1.8, ...(sehir.caddeler ?? []).map((c) => c.kaldirim ?? 0)), Y = (x, z) => zemin.y(x, z), h = (x, z) => zemin.yuzeyY(x, z) - Y(x, z), ev = (x, z) => dizin.icinde(x, z); let boy = 0;
  for (const y of sehir.yollar) {
    if (!y.p || y.p.length < 4 || y.k || y.tunel || y.s === 'yaya' || y.s === 'toprak' || !y.p.some((v, i) => !(i % 2) && v > KUTU[0] && v < KUTU[2] && y.p[i + 1] > KUTU[1] && y.p[i + 1] < KUTU[3])) continue;
    const K = []; let artik = 0; for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], L = Math.hypot(y.p[i] - ax, y.p[i + 1] - az); if (L < 0.05) continue; const tx = (y.p[i] - ax) / L, tz = (y.p[i + 1] - az) / L; let u = artik; for (; u < L; u += ADIM) K.push([ax + tx * u, az + tz * u, tx, tz]); artik = u - L; }
    for (const yan of [1, -1]) {
      const o = y.g / 2 + (y.ty || y.cadde ? cad : 1.8), P = K.map(([x, z, tx, tz]) => { const nx = -tz * yan, nz = tx * yan; return { x: x + nx * o, z: z + nz * o, nx, nz, tx, tz }; });
      // önce ucuz eleme: iki yanında (14 m içinde) kaldırıma yakın ev olan örnekler; yüzey sorgusu yalnız onlara
      const N = P.length, E1 = P.map((p) => ev(p.x + p.nx * 1.7, p.z + p.nz * 1.7)); if (!E1.includes(true)) continue; const sol = new Float64Array(N), sag = new Float64Array(N); for (let i = 0, s = 1e9; i < N; i++) sol[i] = s = E1[i] ? 0 : s + 1; for (let i = N - 1, s = 1e9; i >= 0; i--) sag[i] = s = E1[i] ? 0 : s + 1;
      const dus = P.map((p, i) => { if (E1[i] || (sol[i] + sag[i]) * ADIM > YAPI * 2) return false; const at = (e) => [p.x + p.nx * e, p.z + p.nz * e]; for (const e of [0.1, 0.4, 0.8, EN]) if (ev(...at(e))) return false; if (h(...at(0.15)) > 0.05 || h(...at(-0.15)) < 0.55 || h(...at(EN + 0.1)) > 0.05) return false; for (const e of [0.1, 0.4, 0.8, EN]) if (zemin.engelMi?.(...at(e))) return false; return true; });
      for (let i = 0; i < P.length; i++) {
        if (!dus[i]) continue; let j = i; while (dus[j + 1]) j++;
        const S = P.slice(Math.max(0, i - 1), j + 2), R = S.filter((_, k) => k % ARA === 0 || k === S.length - 1).map((p) => { const x = p.x - p.nx * 0.03, z = p.z - p.nz * 0.03, X = p.x + p.nx * EN, Z = p.z + p.nz * EN; return { a: [x, Y(x, z) + YUK - 0.01, z], b: [X, Y(X, Z) - 0.03, Z], c: [x, Y(x, z) - 0.1, z], p }; }); // ucu bir metre evin ve döşemenin altına girer: arada açıklık kalmaz
        for (let k = 1; k < R.length; k++) { const q = R[k - 1], r = R[k], n = [q.a, r.a, r.b, q.b].map((v) => nokta(t, ...v)); t.yonlu(n[0], n[1], n[2], 0, 1, 0); t.yonlu(n[0], n[2], n[3], 0, 1, 0); }
        for (const [r, s] of [[R[0], -1], [R.at(-1), 1]]) { const n = [r.a, r.b, r.c].map((v) => nokta(t, ...v)); t.yonlu(n[0], n[1], n[2], r.p.tx * s, 0, r.p.tz * s); }
        const X = R.flatMap((r) => [r.a[0], r.b[0]]), Z = R.flatMap((r) => [r.a[2], r.b[2]]); kutular.push([Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]); boy += (j - i + 1) * ADIM;
        i = j;
      }
    }
  }
  if (!t.ni) return { ag: null, kutular, sayi: { rampa: 0, boy: 0, ucgen: 0 } };
  let x = 0, y = 0, z = 0; for (let i = 0; i < t.n; i++) { x += t.p[i * 3] / t.n; y += t.p[i * 3 + 1] / t.n; z += t.p[i * 3 + 2] / t.n; } x = Math.round(x); y = Math.round(y); z = Math.round(z);
  const ag = new THREE.Mesh(t.geometri([-x, -y, -z]), malzeme); ag.name = 'carsi_rampa'; ag.position.set(x, y, z); ag.receiveShadow = true; ag.matrixAutoUpdate = false; ag.updateMatrix();
  return { ag, kutular, sayi: { rampa: kutular.length, boy: Math.round(boy), ucgen: t.ni / 3 } };
}
