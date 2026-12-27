// Köyün ince zemini: 20 m'lik karo ağının tutamadığı dere yatağı ve yarlar (veri/koy/zemin.json; üreten: araclar/koy-zemin-yaz.mjs).
// Yalnız yatağın ve yarın değdiği 20 m'lik gözler N×N küçük göze bölünür (masaüstü 2 m, telefon 4 m), ötekiler aynen kalır. Küçük gözün köşegeni
// Izgara.yukseklik ile aynı yönde, adımı 20'yi tam böler: köy örtüleri (koy-zemin.js ortuKafes) araziyle üst üste oturur.
// İnce gözün kaba komşuya bakan kenarında fark 0'dır (çatlak olmaz). Yolun, banketin ve evin altı oyulmaz: yatak yolda dolgunun altından (menfez) geçer.
//   await inceZeminKur({ karolar, tanim, evler, yolUzak(x, z, enCok), mobil, nefes }) → { say, inceMi(x0, z0, x1, z1), adim, dolgu (yol kenarından dolgu eteğinin ortasına, m) }   karonun yukseklik'i değişir
//   inceAgEkle(karo, g): araziOlustur'un ağını (renklendirildikten sonra) ince gözlerle yeniden kurar, yeni BufferGeometry döner
import * as THREE from './lib/three.module.js';

const sik = (v, a, b) => Math.max(a, Math.min(b, v)), yum = (a, b, v) => { const t = sik((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const rast = (x, z) => { const v = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return v - Math.floor(v); };
const gur = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = yum(0, 1, x - i), v = yum(0, 1, z - j); return (rast(i, j) * (1 - u) + rast(i + 1, j) * u) * (1 - v) + (rast(i, j + 1) * (1 - u) + rast(i + 1, j + 1) * u) * v; };
const YOL_GECIS = 2.4, EV_GECIS = 2.6, EN_AZ = 0.03, SH = 24; // yolun (evin) payından sonra bu kadar yolda yatağa iner

export async function inceZeminKur({ karolar, tanim, evler, yolUzak, mobil, nefes = null }) { // nefes: iş karelere bölünür (telefonda açılış takılmasın)
  let sonNefes = performance.now(); const ara = async () => { if (nefes && performance.now() - sonNefes > 6) { await nefes(); sonNefes = performance.now(); } };
  const N = mobil ? 5 : 10, YOL_PAY = 1.3 + 1.2 * (20 / N), EV_PAY = 0.4 + 0.65 * (20 / N); // yol kenarından bu kadar öteye dek zemin oyulmaz (banket + bir küçük göz: gözün eğimi bankete taşmasın)
  const kova = new Map(), no = (a, c) => (a + 8192) * 16384 + (c + 8192), ekle = (s, R) => {
    for (let a = Math.floor((Math.min(s.ax, s.bx) - R) / SH); a <= Math.floor((Math.max(s.ax, s.bx) + R) / SH); a++) for (let c = Math.floor((Math.min(s.az, s.bz) - R) / SH); c <= Math.floor((Math.max(s.az, s.bz) + R) / SH); c++) { const k = no(a, c); let L = kova.get(k); if (!L) kova.set(k, (L = [])); L.push(s); } };
  const cizgiler = [];
  for (const t of tanim) {
    for (const d of t.dereler) { const c = { d }; cizgiler.push(c); for (let i = 1; i < d.n.length; i++) { const [ax, az] = d.n[i - 1], [bx, bz] = d.n[i]; ekle({ c, ax, az, bx, bz, i }, d.k[i][1] + d.k[i][2] * 1.5 + 1); } }
    for (const y of t.yarlar) { let s = 0; const c = { y, boy: 0 }; cizgiler.push(c); for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az); ekle({ c, ax, az, bx, bz, i, s, L }, y.r); s += L; } c.boy = s; }
  }
  // evler: kenarları kovada; içi ve çevresi oyulmaz
  const evKova = new Map(), ER = EV_PAY + EV_GECIS;
  for (const p of evler) { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    for (let a = Math.floor((x0 - ER) / SH); a <= Math.floor((x1 + ER) / SH); a++) for (let c = Math.floor((z0 - ER) / SH); c <= Math.floor((z1 + ER) / SH); c++) { const k = no(a, c); let L = evKova.get(k); if (!L) evKova.set(k, (L = [])); L.push(p); } }
  const evUzak = (x, z) => { let e = 1e9; for (const p of evKova.get(no(Math.floor(x / SH), Math.floor(z / SH))) ?? []) { let ic = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, az] = p[j], [bx, bz] = p[i], dx = bx - ax, dz = bz - az, t = sik(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1); e = Math.min(e, Math.hypot(x - ax - dx * t, z - az - dz * t)); if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) ic = !ic; }
    if (ic) return 0; } return e; };
  // tabandan (20 m'lik ağ) fark: y0 o noktanın eski yüksekliği. Çıktı 2: cins (0 düz, 1 yatağın tabanı, 2 toprak yamaç, 3 bazalt yar)
  const son = [0, 0], enY = new Map();
  const farkHam = (x, z, y0) => {
    const L = kova.get(no(Math.floor(x / SH), Math.floor(z / SH))); son[0] = 0; if (!L) return 0; enY.clear();
    for (const s of L) { const dx = s.bx - s.ax, dz = s.bz - s.az, t = sik(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz || 1), 0, 1), u = Math.hypot(x - s.ax - dx * t, z - s.az - dz * t), e = enY.get(s.c); if (!e || u < e.u) enY.set(s.c, { u, t, s, yan: dx * (z - s.az) - dz * (x - s.ax) }); }
    let yar = 0, cins = 0;
    for (const [c, { u, t, s, yan }] of enY) if (c.y) {
      const { h, r, y: alcak } = c.y; if (u >= r) continue; const b = s.s + s.L * t, uc = yum(0, 22, b) * yum(0, 22, c.boy - b) * (0.72 + 0.5 * gur(b / 9, h * 3.7)); if (uc <= 0) continue;
      // çizgi düz değil: 6 ve 2,5 m'lik girinti çıkıntı. Dik yüz ~2 m enli
      const im = u * (yan * alcak > 0 ? -1 : 1) + (gur(x / 6, z / 6) - 0.5) * 3 + (gur(x / 2.5, z / 2.5) - 0.5) * 1.2, f = Math.max(0, 1 - Math.abs(im) / r) ** 2;
      yar += h * 0.5 * uc * f * sik(im / 1.1, -1, 1); if (Math.abs(im) < 2.4 && uc > 0.3) cins = c.y.kaya ? 3 : 2;
    }
    let y = y0 + yar;
    for (const [c, { u, t, s }] of enY) if (c.d) {
      const a = c.d.k[s.i - 1], b = c.d.k[s.i], kot = a[0] + (b[0] - a[0]) * t, tb = (a[1] + (b[1] - a[1]) * t) * (0.92 + 0.3 * gur(x / 9, z / 9)), ym = (a[2] + (b[2] - a[2]) * t) * (0.7 + 0.7 * gur(x / 7 + 40, z / 7)); if (u >= tb + ym) continue;
      const g = sik((u - tb) / ym, 0, 1), hedef = kot + (g ? 0 : 0.16 * (u / tb) ** 2) + Math.max(0, y0 + yar - kot) * (1 - (1 - g) ** 1.35); // taban ortaya doğru hafif çukur; yamaç dipte dik, üstte yayvan
      if (hedef < y) { y = hedef; cins = g < 0.12 ? 1 : 2; }
    }
    son[0] = cins; return y - y0;
  };
  const maske = (x, z) => { const y = yum(YOL_PAY, YOL_PAY + YOL_GECIS, yolUzak(x, z, YOL_PAY + YOL_GECIS)); return y && y * yum(EV_PAY, ER, evUzak(x, z)); };
  const fark = (x, z, y0) => { const f = farkHam(x, z, y0); if (!f) return 0; const c = son[0], m = maske(x, z); son[0] = c; return f * m; };

  // aday gözler: kovaların değdiği 20 m'lik gözler
  let say = 0; const ince = new Set(), gozNo = (i, j) => (i + 8192) * 16384 + (j + 8192), isler = [];
  const S = cizgiler.flatMap((c) => (c.d ?? c.y).n), P = 30, kx0 = Math.min(...S.map((q) => q[0])) - P, kx1 = Math.max(...S.map((q) => q[0])) + P, kz0 = Math.min(...S.map((q) => q[1])) - P, kz1 = Math.max(...S.map((q) => q[1])) + P;
  for (const t of karolar) {
    if (t.x0 > kx1 || t.x1 < kx0 || t.z0 > kz1 || t.z1 < kz0) continue;
    const G = t.dx, n = t.nx - 1, eski = (x, z) => Object.getPrototypeOf(t).yukseklik.call(t, x, z), gi0 = Math.round(t.x0 / G), gj0 = Math.round(t.z0 / G);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x0 = t.x0 + i * G, z0 = t.z0 + j * G; let var_ = false; for (let a = Math.floor(x0 / SH); a <= Math.floor((x0 + G) / SH) && !var_; a++) for (let c = Math.floor(z0 / SH); c <= Math.floor((z0 + G) / SH); c++) if (kova.has(no(a, c))) { var_ = true; break; }
      if (!var_) continue; await ara();
      const M = N + 1, y = new Float32Array(M * M), d = new Float32Array(M * M), c = new Uint8Array(M * M); let en = 0;
      for (let q = 0; q < M; q++) for (let p = 0; p < M; p++) { const x = x0 + (p * G) / N, z = z0 + (q * G) / N, k = q * M + p; y[k] = eski(x, z); d[k] = fark(x, z, y[k]); c[k] = son[0]; en = Math.max(en, Math.abs(d[k])); }
      if (en > EN_AZ) { ince.add(gozNo(gi0 + i, gj0 + j)); isler.push({ t, i, j, gi: gi0 + i, gj: gj0 + j, y, d, c }); }
    }
  }
  const varMi = (a, b) => ince.has(gozNo(a, b));
  for (const o of isler) { // kaba komşuya bakan kenar ve köşe eski yüksekliğinde kalır
    const { gi, gj, y, d, c, t } = o, M = N + 1, sil = (p, q) => { const k = q * M + p; d[k] = 0; c[k] = 0; }, B = varMi(gi - 1, gj), D = varMi(gi + 1, gj), K = varMi(gi, gj - 1), S = varMi(gi, gj + 1);
    for (let q = 0; q < M; q++) { if (!B) sil(0, q); if (!D) sil(N, q); if (!K) sil(q, 0); if (!S) sil(q, N); }
    if (!varMi(gi - 1, gj - 1)) sil(0, 0); if (!varMi(gi + 1, gj - 1)) sil(N, 0); if (!varMi(gi - 1, gj + 1)) sil(0, N); if (!varMi(gi + 1, gj + 1)) sil(N, N);
    for (let k = 0; k < y.length; k++) y[k] += d[k];
    if (!t.goz) {
      t.goz = new Map(); const G = t.dx, n = t.nx, taban = Object.getPrototypeOf(t).yukseklik;
      t.yukseklik = (x, z) => {
        const fx = sik((x - t.x0) / G, 0, n - 1.000001), fz = sik((z - t.z0) / G, 0, n - 1.000001), i = Math.floor(fx), j = Math.floor(fz), e = t.goz.get(j * n + i); if (!e) return taban.call(t, x, z);
        const u = Math.min((fx - i) * N, N - 1e-6), v = Math.min((fz - j) * N, N - 1e-6), p = Math.floor(u), q = Math.floor(v), s = u - p, w = v - q, k = q * M + p, h = e.y; // araziOlustur'la aynı köşegen
        return s + w <= 1 ? h[k] + (h[k + 1] - h[k]) * s + (h[k + M] - h[k]) * w : h[k + M + 1] + (h[k + M] - h[k + M + 1]) * (1 - s) + (h[k + 1] - h[k + M + 1]) * (1 - w);
      };
    }
    t.goz.set(o.j * t.nx + o.i, o); say++;
  }
  // taşlar: yarın yüzünde iri bloklar, dibinde moloz, yatakta çakıl. [x, z, yarıçap, cins (0 yüz, 1 moloz, 2 çakıl)]
  const kayalar = [], tas = (x, z, r, cins, en = 0.55) => { if (maske(x, z) > en) kayalar.push([x, z, r, cins]); };
  for (const t of tanim) {
    for (const y of t.yarlar) { let boy = 0, s = 0; for (let i = 1; i < y.n.length; i++) boy += Math.hypot(y.n[i][0] - y.n[i - 1][0], y.n[i][1] - y.n[i - 1][1]);
      for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L, nx = -tz * y.y, nz = tx * y.y, ad = mobil ? 3.2 : 1.35; // n: alçak yana
        for (let q = 0; q < L; q += ad) { const b = s + q, uc = yum(0, 18, b) * yum(0, 18, boy - b), x = ax + tx * q, z = az + tz * q; if (uc < 0.12) continue;
          const sira = y.kaya ? (mobil ? 2 : 2 + Math.round(y.h / 3)) : 1; for (let k = 0; k < sira; k++) { const a = rast(x + k * 3.1, z), o = -1.6 + (3.4 * (k + a)) / sira; if (y.kaya || a > 0.6) tas(x + nx * o + tx * (a - 0.5), z + nz * o + tz * (a - 0.5), (0.55 + 0.75 * rast(z, x + k)) * (0.5 + 0.5 * uc) * (mobil ? 1.5 : 1) * (0.7 + y.h * 0.06), 0); }
          for (let k = 0; k < (mobil ? 1 : 2); k++) { const a = rast(x, z + k * 7.7), o = 2.5 + 9 * a * a; if (rast(z + k, x) < (y.kaya ? 0.75 : 0.25) * uc) tas(x + nx * o, z + nz * o, 0.22 + 0.7 * rast(x + 9 * k, z) ** 2, 1); } }
        s += L; } }
    await ara();
    for (const d of t.dereler) for (let i = 1; i < d.n.length; i++) { const [ax, az] = d.n[i - 1], [bx, bz] = d.n[i], L = Math.hypot(bx - ax, bz - az) || 1; for (let q = 0; q < (mobil ? 1 : 5); q++) { const a = rast(ax + q, az), u = rast(az, ax + q * 2.3) * 2 - 1, w = d.k[i][1] * 1.25; tas(ax + (bx - ax) * a - ((bz - az) / L) * u * w, az + (bz - az) * a + ((bx - ax) / L) * u * w, 0.09 + 0.36 * rast(ax * 1.7 + q, az) ** 3, 2, 0.9); } }
  }
  return { say, N, kayalar, adim: 20 / N, dolgu: YOL_PAY + YOL_GECIS * 0.5, inceMi: (x0, z0, x1, z1) => { for (let a = Math.floor(x0 / 20); a <= Math.floor(x1 / 20); a++) for (let b = Math.floor(z0 / 20); b <= Math.floor(z1 / 20); b++) if (varMi(a, b)) return true; return false; } };
}

const R_TABAN = new THREE.Color('#6d6a43'), R_YAMAC = new THREE.Color('#8b6f50'), R_YAMAC2 = new THREE.Color('#75593f'), R_BAZALT = new THREE.Color('#4d443d'), R_BAZALT2 = new THREE.Color('#6b5a4b');
export function inceAgEkle(t, g) {
  if (!t.goz?.size) return g;
  const n = t.nx, G = t.dx, ad = Object.keys(g.attributes), eskiI = g.index.array, N0 = n * n, A = Object.fromEntries(ad.map((a) => [a, { eski: g.attributes[a].array, b: g.attributes[a].itemSize, yeni: [] }])), I = [], hN = A.position.eski.length / 3;
  let sonNo = hN; const _r = new THREE.Color();
  // kaba gözler (ince olanlar hariç) ve kenar eteği (ince gözün üstündeki parça hariç: yatağın önünde duvar gibi duruyordu)
  const goz = (n - 1) * (n - 1) * 6; for (let q = 0; q < goz; q += 6) { const c = q / 6, i = c % (n - 1), j = (c - i) / (n - 1); if (t.goz.has(j * n + i)) continue; for (let e = 0; e < 6; e++) I.push(eskiI[q + e]); }
  const kenarGoz = (k) => { const L = n - 1; return k < L ? [k, 0] : k < 2 * L ? [n - 2, k - L] : k < 3 * L ? [n - 2 - (k - 2 * L), n - 2] : [0, n - 2 - (k - 3 * L)]; }; // araziHesap'taki kenar sırası: üst, sağ, alt, sol
  for (let q = goz, k = 0; q < eskiI.length; q += 12, k++) { const [i, j] = kenarGoz(k); if (t.goz.has(j * n + i)) continue; for (let e = 0; e < 12; e++) I.push(eskiI[q + e]); }
  const kose = (o, p, q, N, dus = 0) => { // eski köşelerin aradeğeri + yeni yükseklik, eğim ve renk
    const M = N + 1, k = q * M + p, s = p / N, w = q / N, a = o.j * n + o.i, alt = s + w <= 1, V = alt ? [[a, 1 - s - w], [a + 1, s], [a + n, w]] : [[a + n + 1, s + w - 1], [a + n, 1 - s], [a + 1, 1 - w]], al = (d, b, e) => V.reduce((T, [v, u]) => T + d[v * b + e] * u, 0), h = G / N;
    const c = o.c[k], d = o.d, dx = (d[k + (p < N ? 1 : 0)] - d[k - (p ? 1 : 0)]) / (h * ((p < N) + (p > 0))), dz = (d[k + (q < N ? M : 0)] - d[k - (q ? M : 0)]) / (h * ((q < N) + (q > 0)));
    const x = t.x0 + (o.i + s) * G, z = t.z0 + (o.j + w) * G;
    for (const e of ad) { const { eski, b, yeni } = A[e];
      if (e === 'position') yeni.push(x, o.y[k] - dus, z);
      else if (e === 'normal') { const ny = Math.max(0.2, al(eski, 3, 1)), nx = al(eski, 3, 0) / ny - dx, nz = al(eski, 3, 2) / ny - dz, l = Math.hypot(nx, 1, nz); yeni.push(nx / l, 1 / l, nz / l); }
      else if (e === 'color') { _r.setRGB(al(eski, 3, 0), al(eski, 3, 1), al(eski, 3, 2)); const eg = Math.hypot(dx, dz), r = gur(x / 3.1, z / 3.1), der = yum(0.1, 0.7, Math.abs(d[k]));
        if (c === 1) _r.lerp(R_TABAN, 0.75 * der); else if (c === 3) _r.lerp(r > 0.5 ? R_BAZALT : R_BAZALT2, 0.85 * der); if (c !== 1 && eg > 0.25 && c !== 3) _r.lerp(r > 0.5 ? R_YAMAC : R_YAMAC2, 0.8 * yum(0.25, 0.7, eg));
        const m = (0.9 + 0.2 * rast(x, z)) * (dus ? 0.8 : 1); yeni.push(_r.r * m, _r.g * m, _r.b * m); }
      else if (e === 'ekiliM') yeni.push(Math.abs(d[k]) > 0.05 ? 0 : al(eski, 1, 0)); // yatakta tarla şeridi olmaz
      else for (let v = 0; v < b; v++) yeni.push(al(eski, b, v)); }
    return sonNo++;
  };
  for (const o of t.goz.values()) {
    const M = Math.round(Math.sqrt(o.y.length)), N = M - 1, b0 = sonNo; for (let q = 0; q < M; q++) for (let p = 0; p < M; p++) kose(o, p, q, N);
    for (let q = 0; q < N; q++) for (let p = 0; p < N; p++) { const a = b0 + q * M + p; I.push(a, a + M, a + 1, a + 1, a + M, a + M + 1); }
    const etek = (L) => { const E = L.map(([p, q]) => [b0 + q * M + p, kose(o, p, q, N, 40)]); for (let e = 1; e < E.length; e++) { const [a, a2] = E[e - 1], [b, b2] = E[e]; I.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); } }, S = Array.from({ length: M }, (_, k) => k);
    if (o.j === 0) etek(S.map((k) => [k, 0])); if (o.j === n - 2) etek(S.map((k) => [k, N])); if (o.i === 0) etek(S.map((k) => [0, k])); if (o.i === n - 2) etek(S.map((k) => [N, k]));
  }
  const y = new THREE.BufferGeometry();
  for (const e of ad) { const { eski, b, yeni } = A[e], T = new Float32Array(eski.length + yeni.length); T.set(eski); T.set(yeni, eski.length); y.setAttribute(e, new THREE.BufferAttribute(T, b)); }
  y.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1)); y.computeBoundingSphere(); g.dispose(); return y;
}
