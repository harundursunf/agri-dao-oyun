// Yolların kesiştiği yerler ve yola giren binalar, tarayıcısız, saniyeler sürer; dosya değiştirmez. Oyundaki veri ve çizilen gerçek üçgenler (ornek/sahne.js yollarOlustur).
//   node araclar/ilce-kavsak.mjs <ilçe> [--yaz]      --yaz: yerleri de listeler ((x,z) ve ölçü)
//   veri   : düğümsüz kesişme (yol ağı orada bağlı değil: yol tarifi ve trafik dönemez), aynı yönde üst üste giden yol, başka yolun içinde bağsız biten uç
//   çizim  : çift kaplama ve titreme (iki yol üst üste, 3 cm'den yakın), çizilen yüzeyde basamak, yolun üstüne çıkan toprak
//   bina   : bina kenarı ile çizilen yol üçgeni kesişiyor mu (dış kenarlar 25 cm'de bir)
// KUSUR (çıkış 1): düğümsüz kesişme (köprü ve tek yönlü kol dışında), kaplamanın %0,5'inden çok çift kaplama, köprü dışında 20 cm'den büyük basamak, yola 10 cm'den çok giren bina.
import { readFileSync } from 'node:fs'; import { registerHooks } from 'node:module';
const KOK = new URL('../ornek/', import.meta.url);
const ham = (f) => { try { return readFileSync(new URL(f, KOK)); } catch { return null; } };
const al = (f) => { const b = ham(f); return b && JSON.parse(b); };
const kayan = (f) => { const b = ham(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
async function dunya(ilce, { ciz = true, mobil = true } = {}) {
  globalThis.location = new URL(`http://x/?ilce=${ilce}`); globalThis.fetch = async (u) => { const b = ham(String(u)); return new Response(b ?? '', { status: b ? 200 : 404 }); };
  registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: new URL('lib/three.module.js', KOK).href, shortCircuit: true } : s.startsWith('three/addons/') ? { url: new URL('lib/jsm/' + s.slice(13), KOK).href, shortCircuit: true } : n(s, c)) });
  const I = (f) => import(new URL(f, KOK)), THREE = await I('lib/three.module.js'); THREE.TextureLoader.prototype.loadAsync = async () => ({});
  const { VERI, DOGU, ilceYapiVeri } = await I('ilce.js'), M = await I('mahalle.js'), S = await I('sahne.js');
  const w = console.warn; console.warn = () => {};
  const sehir = al(VERI + 'sehir.json'), bolgeler = al(VERI + 'bolgeler.json') ?? {}, meta = al(VERI + 'meta.json'), yakinH = kayan(VERI + 'yakin.bin'), ortu = ham(VERI + 'yakin-ortu.bin');
  const t0 = performance.now(); M.mahalleVeriHazirla(sehir, {}, await M.mahalleleriYukle(async (y) => al(y))); const msVeri = performance.now() - t0;
  if (DOGU) { (await I('avm.js')).avmVeriHazirla(sehir, {}); const st = await I('stadyum.js'); st.stadyumVeriHazirla(sehir); st.stadyumZeminDuzle(meta.yakin, yakinH); (await I('saray-cevre.js')).sarayCevreVeriHazirla(sehir, {}); }
  await ilceYapiVeri(sehir, meta.yakin, ortu); console.warn = w;
  const zemin = new S.Zemin(new S.Izgara(meta.yakin, yakinH), new S.Izgara(meta.uzak, kayan(VERI + 'uzak.bin')), []), cizilen = sehir.yolDolgu ? [...sehir.yollar, ...sehir.yolDolgu] : sehir.yollar;
  const O = { I, THREE, M, S, sehir, bolgeler, meta, zemin, cizilen, msVeri };
  if (ciz) { S.AYAR.mobil = mobil; S.AYAR.malzeme = (t, oz, T) => Object.assign(new T.MeshLambertMaterial(oz), { userData: { yolCizgiGolgelendirici: t === 'yol' } }); const t1 = performance.now(); O.agler = S.yollarOlustur(cizilen, sehir.dereler ?? [], zemin); O.msYol = performance.now() - t1; }
  return O;
}
const ilce = process.argv[2], yaz = process.argv.includes('--yaz'); if (!/^[a-z]+$/.test(ilce ?? '')) { console.error('kullanım: node araclar/ilce-kavsak.mjs <ilçe> [--yaz]'); process.exit(2); }
const W = await dunya(ilce), { S: SAHNE, sehir, zemin, agler } = W, kusur = [];
{ // ---- veri ----
  const Y = sehir.yollar, arac = (y) => y.s !== 'yaya' && !y.tunel;
  // parçalar
  const S = [], H = 24, kova = new Map(), an = (a, c) => (a + 32768) * 65536 + c + 32768;
  Y.forEach((y, i) => { if (!arac(y)) return; let s = 0; for (let j = 2; j < y.p.length; j += 2) { const ax = y.p[j - 2], az = y.p[j - 1], bx = y.p[j], bz = y.p[j + 1], L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue; const q = { y, i, j, ax, az, bx, bz, L, s }, k = S.push(q) - 1, r = y.g / 2 + 6; s += L;
    for (let a = Math.floor((Math.min(ax, bx) - r) / H); a <= Math.floor((Math.max(ax, bx) + r) / H); a++) for (let c = Math.floor((Math.min(az, bz) - r) / H); c <= Math.floor((Math.max(az, bz) + r) / H); c++) { const g = an(a, c); (kova.get(g) ?? kova.set(g, []).get(g)).push(k); } } });
  const uz = new Map(); Y.forEach((y, i) => { let L = 0; for (let j = 2; j < y.p.length; j += 2) L += Math.hypot(y.p[j] - y.p[j - 2], y.p[j + 1] - y.p[j - 1]); uz.set(i, L); });
  const dug = new Map(); Y.forEach((y, i) => { if (arac(y)) for (let j = 0; j < y.p.length; j += 2) { const k = Math.round(y.p[j] * 2) + ',' + Math.round(y.p[j + 1] * 2); (dug.get(k) ?? dug.set(k, new Set()).get(k)).add(i); } });
  // 1) düğümsüz kesişme
  const kes = [], gor = new Set();
  for (const l of kova.values()) for (let a = 0; a < l.length; a++) for (let b = a + 1; b < l.length; b++) { const p = S[l[a]], q = S[l[b]]; if (p.i === q.i) continue; const k = l[a] < l[b] ? l[a] * 1e6 + l[b] : l[b] * 1e6 + l[a]; if (gor.has(k)) continue; gor.add(k);
    const dx = p.bx - p.ax, dz = p.bz - p.az, ex = q.bx - q.ax, ez = q.bz - q.az, D = dx * ez - dz * ex; if (Math.abs(D) < 1e-9) continue; const t = ((q.ax - p.ax) * ez - (q.az - p.az) * ex) / D, u = ((q.ax - p.ax) * dz - (q.az - p.az) * dx) / D; if (t < 0 || t > 1 || u < 0 || u > 1) continue;
    const x = p.ax + dx * t, z = p.az + dz * t; // iki yolun 1,5 m içinde ortak düğümü var mı
    let ort = false; for (const w of [p, q]) for (let j = 0; j < w.y.p.length; j += 2) if (Math.hypot(w.y.p[j] - x, w.y.p[j + 1] - z) < 1.5) { const o = w === p ? q : p; for (let m = 0; m < o.y.p.length; m += 2) if (Math.hypot(o.y.p[m] - w.y.p[j], o.y.p[m + 1] - w.y.p[j + 1]) < 0.75) ort = true; }
    if (!ort) kes.push({ x, z, a: p.i, b: q.i, aci: Math.asin(Math.min(1, Math.abs(D) / p.L / q.L)) * 57.3, kopru: !!(p.y.k || q.y.k), ty: !!(p.y.ty || q.y.ty) }); }
  // 2) aynı yöne üst üste: eksen başka yolun içinde (yarı genişliğin 0,8'i) ve açı < 25°, kesintisiz en az 6 m
  const par = [], ucta = [];
  Y.forEach((y, i) => { if (!arac(y) || y.k) return; let ac = null; const bitir = () => { if (ac && ac.L >= 6) par.push(ac); ac = null; };
    let s = 0; for (let j = 2; j < y.p.length; j += 2) { const ax = y.p[j - 2], az = y.p[j - 1], bx = y.p[j], bz = y.p[j + 1], L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue; const n = Math.max(1, Math.ceil(L)); for (let k = 0; k < n; k++) { const f = (k + 0.5) / n, x = ax + (bx - ax) * f, z = az + (bz - az) * f; let en = null;
      for (const q of kova.get(an(Math.floor(x / H), Math.floor(z / H))) ?? []) { const r = S[q]; if (r.i === i || r.y.k) continue; if (r.y.g < y.g || (r.y.g === y.g && r.i > i)) continue; const ex = r.bx - r.ax, ez = r.bz - r.az, c = Math.abs(((bx - ax) * ex + (bz - az) * ez) / L / r.L); if (c < 0.9) continue; const u = Math.max(0, Math.min(1, ((x - r.ax) * ex + (z - r.az) * ez) / (r.L * r.L))), d = Math.hypot(r.ax + ex * u - x, r.az + ez * u - z); if (d < (r.y.g / 2) * 0.9 && (!en || d < en.d)) en = { d, i: r.i }; }
      if (en && ac && ac.b === en.i) { ac.L += L / n; ac.x1 = x; ac.z1 = z; ac.d = Math.max(ac.d, en.d); } else { bitir(); if (en) ac = { a: i, b: en.i, L: L / n, x, z, x1: x, z1: z, d: en.d, s: s + L * f }; } } s += L; } bitir(); });
  // 3) yolun içinde başlayan ya da biten uç (ortak düğümü yok)
  Y.forEach((y, i) => { if (!arac(y) || y.k) return; for (const u of [0, y.p.length - 2]) { const x = y.p[u], z = y.p[u + 1], k = Math.round(x * 2) + ',' + Math.round(z * 2); if ([...dug.get(k)].some((q) => q !== i)) continue; let en = null; for (const q of kova.get(an(Math.floor(x / H), Math.floor(z / H))) ?? []) { const r = S[q]; if (r.i === i || r.y.k) continue; const ex = r.bx - r.ax, ez = r.bz - r.az, t = Math.max(0, Math.min(1, ((x - r.ax) * ex + (z - r.az) * ez) / (r.L * r.L))), d = Math.hypot(r.ax + ex * t - x, r.az + ez * t - z) - r.y.g / 2; if (!en || d < en.d) en = { d, i: r.i }; } if (en && en.d < 2.5) ucta.push({ a: i, b: en.i, d: en.d, x, z, L: uz.get(i) }); } });
  const ad = (i) => `${i}${Y[i].s[0] + Y[i].s[1]}${Y[i].g}${Y[i].ty ? 't' : ''}`;
  const n2 = kes.filter((k) => !k.kopru && !k.ty);
  if (n2.length) kusur.push(`düğümsüz kesişme ${n2.length}`);
  console.log(`veri   ${ilce}: yol ${Y.length}, düğümsüz kesişme ${kes.length} (köprülü ${kes.filter((k) => k.kopru).length}, tek yönlü kolda ${kes.filter((k) => k.ty && !k.kopru).length}, kalan ${n2.length}); yan yana üst üste ${par.length} yer ${par.reduce((a, p) => a + p.L, 0).toFixed(0)} m; düğümsüz uç yol içinde ${ucta.filter((u) => u.d <= 0).length}, 2,5 m yakında ${ucta.filter((u) => u.d > 0).length}`);
  if (yaz) { console.log('kesişme:', kes.map((k) => `${ad(k.a)}×${ad(k.b)} (${k.x.toFixed(1)},${k.z.toFixed(1)}) ${k.aci.toFixed(0)}°${k.kopru ? ' KÖPRÜ' : ''}`).join(' · '));
    console.log('yan yana:', par.sort((a, b) => b.L - a.L).map((p) => `${ad(p.a)}|${ad(p.b)} ${p.L.toFixed(0)} m d${p.d.toFixed(1)} s${p.s.toFixed(0)}/${uz.get(p.a).toFixed(0)} (${p.x.toFixed(0)},${p.z.toFixed(0)})→(${p.x1.toFixed(0)},${p.z1.toFixed(0)})`).join(' · '));
    console.log('uç:', ucta.map((u) => `${ad(u.a)}→${ad(u.b)} (${u.x.toFixed(1)},${u.z.toFixed(1)}) ${u.d.toFixed(1)}`).join(' · ')); }
}
{ // ---- çizim: üçgenler 0,5 m ızgarada ----
  const T = []; let uc = 0, ko = 0; for (const m of agler) { const g = m.geometry, P = g.attributes.position.array, B = g.attributes.yolB?.array, C = g.attributes.color.array, X = g.index.array; ko += P.length / 3; uc += X.length / 3; T.push({ P, B, C, X }); }
  const A = 0.5, KARO = 128, karo = new Map(), an = (a, c) => (a + 32768) * 65536 + c + 32768;
  T.forEach((t, m) => { for (let i = 0; i < t.X.length; i += 3) { const a = t.X[i] * 3, b = t.X[i + 1] * 3, c = t.X[i + 2] * 3, P = t.P; if (t.B && t.B[t.X[i] * 4 + 2] === 0) continue; // dere, taş, yaya
    const x0 = Math.min(P[a], P[b], P[c]), x1 = Math.max(P[a], P[b], P[c]), z0 = Math.min(P[a + 2], P[b + 2], P[c + 2]), z1 = Math.max(P[a + 2], P[b + 2], P[c + 2]);
    for (let p = Math.floor(x0 / KARO); p <= Math.floor(x1 / KARO); p++) for (let q = Math.floor(z0 / KARO); q <= Math.floor(z1 / KARO); q++) { const k = an(p, q); (karo.get(k) ?? karo.set(k, []).get(k)).push(m, i); } } });
  const N = KARO / A; const gomY = []; let gom = 0, alan = 0, cift = 0, titreme = 0, bas = 0; const basY = [], titY = [], b20 = [];
  const RENKK = (t, v) => Math.round(t.C[v * 3] * 1000);
  for (const [k, L] of karo) { const p0 = Math.floor(k / 65536) - 32768, q0 = (k % 65536) - 32768, H = Array(N * N);
    for (let r = 0; r < L.length; r += 2) { const t = T[L[r]], i = L[r + 1], P = t.P, va = t.X[i], vb = t.X[i + 1], vc = t.X[i + 2], a = va * 3, b = vb * 3, c = vc * 3, ax = P[a], az = P[a + 2], bx = P[b], bz = P[b + 2], cx = P[c], cz = P[c + 2], d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz); if (Math.abs(d) < 1e-9) continue;
      const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - p0 * KARO) / A - 0.37)), i1 = Math.min(N - 1, Math.floor((Math.max(ax, bx, cx) - p0 * KARO) / A - 0.37)), j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - q0 * KARO) / A - 0.41)), j1 = Math.min(N - 1, Math.floor((Math.max(az, bz, cz) - q0 * KARO) / A - 0.41));
      const gx = ((bz - cz) * (P[a + 1] - P[c + 1]) + (cz - az) * (P[b + 1] - P[c + 1])) / d, gz = ((cx - bx) * (P[a + 1] - P[c + 1]) + (ax - cx) * (P[b + 1] - P[c + 1])) / d;
      for (let j = j0; j <= j1; j++) for (let e = i0; e <= i1; e++) { const x = p0 * KARO + (e + 0.37) * A, z = q0 * KARO + (j + 0.41) * A, l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d; if (l1 < 0 || l2 < 0 || l1 + l2 >= 1) continue;
        const l3 = 1 - l1 - l2, y = l1 * P[a + 1] + l2 * P[b + 1] + l3 * P[c + 1], B = t.B, o = B ? l1 * B[va * 4] + l2 * B[vb * 4] + l3 * B[vc * 4] : 0, s = B ? l1 * B[va * 4 + 1] + l2 * B[vb * 4 + 1] + l3 * B[vc * 4 + 1] : 0, tur = B ? B[va * 4 + 2] : 0; (H[j * N + e] ??= []).push({ y, o, s, tur, r: RENKK(t, va), gx, gz }); } }
    const ust = new Float32Array(N * N).fill(NaN), GX = new Float32Array(N * N), GZ = new Float32Array(N * N);
    for (let q = 0; q < N * N; q++) { const h = H[q]; if (!h) continue; alan++; h.sort((a, b) => b.y - a.y); ust[q] = h[0].y; GX[q] = h[0].gx; GZ[q] = h[0].gz; { const x = p0 * KARO + (q % N + 0.37) * A, z = q0 * KARO + (Math.floor(q / N) + 0.41) * A, f = zemin.y(x, z) - h[0].y; if (f > 0.02) { gom++; gomY.push([f, x, z]); } } if (h.length < 2) continue;
      // aynı yolun komşu dörtgeni (köşe dönüşünde kat) sayılmaz: o ve s yakın, renk aynı
      const g = h.find((f, n) => n && !(f.r === h[0].r && f.tur === h[0].tur && Math.abs(f.o - h[0].o) < 1.5 && Math.abs(f.s - h[0].s) < 6)); if (!g) continue; cift++; const x = p0 * KARO + (q % N + 0.37) * A, z = q0 * KARO + (Math.floor(q / N) + 0.41) * A;
      if (h[0].y - g.y < 0.03) { titreme++; titY.push([x, z]); } }
    for (let j = 0; j < N - 1; j++) for (let e = 0; e < N - 1; e++) { const q = j * N + e, y = ust[q]; if (Number.isNaN(y)) continue; for (const w of [q + 1, q + N]) { const v = ust[w]; if (Number.isNaN(v)) continue; const x = p0 * KARO + (e + 0.37) * A, z = q0 * KARO + (j + 0.41) * A, x2 = w === q + 1 ? x + A : x, z2 = w === q + 1 ? z : z + A, f = Math.min(Math.abs(v - y), Math.abs(v - y - (w === q + 1 ? GX[q] + GX[w] : GZ[q] + GZ[w]) * 0.5 * A)); if (f > 0.05) { bas++; basY.push([f, x, z]); if (f > 0.2 && zemin.kopruY(x, z) === null) b20.push([f, x, z]); } } } }
  const kume = (Y, i = 0) => { const K = []; for (const y of Y) { const x = y[i], z = y[i + 1], e = K.find((k) => Math.hypot(k.x - x, k.z - z) < 10); if (e) { e.n++; if (i && y[0] > e.f) { e.f = y[0]; e.x = x; e.z = z; } } else K.push({ x, z, n: 1, f: i ? y[0] : 0 }); } return K; };
  const gk = kume(gomY.sort((a, b) => b[0] - a[0]).slice(0, 8000), 1); const m2 = (n) => (n * A * A).toFixed(0);
  const bk = kume(basY.sort((a, b) => b[0] - a[0]).slice(0, 4000), 1), tk = kume(titY.length > 60000 ? titY.filter((_, i) => i % 8 === 0) : titY);
  const b20k = kume(b20, 1); if (cift > alan * 0.005) kusur.push(`çift kaplama ${m2(cift)} m²`); if (b20k.length) kusur.push(`köprü dışında 20 cm'den büyük basamak ${b20k.length} yerde ${b20k.slice(0, 6).map((b) => `(${b.x.toFixed(0)},${b.z.toFixed(0)}) ${(b.f * 100).toFixed(0)}cm`).join(' ')}`);
  console.log(`çizim  köşe ${ko}, üçgen ${uc}, kurulum ${W.msYol.toFixed(0)} ms · kaplama ${m2(alan)} m², çift ${m2(cift)} m², titreme (<3 cm) ${m2(titreme)} m² ${tk.length} yerde · basamak >5 cm ${bas}, >8 cm ${basY.filter((b) => b[0] > 0.08).length}, >12 cm ${basY.filter((b) => b[0] > 0.12).length}, >20 cm ${basY.filter((b) => b[0] > 0.2).length} (${bk.filter((b) => b.f > 0.12).length} yerde >12 cm) · toprak yolun üstünde ${m2(gom)} m² ${gk.length} yerde`);
  if (yaz) { console.log('gömülü:', gk.sort((a, b) => b.f - a.f).slice(0, 30).map((b) => `(${b.x.toFixed(0)},${b.z.toFixed(0)}) ${(b.f * 100).toFixed(0)}cm×${b.n}`).join(' · ')); console.log('basamak:', bk.sort((a, b) => b.f - a.f).slice(0, 40).map((b) => `(${b.x.toFixed(0)},${b.z.toFixed(0)}) ${(b.f * 100).toFixed(0)}cm×${b.n}`).join(' · ')); console.log('titreme:', tk.sort((a, b) => b.n - a.n).slice(0, 30).map((b) => `(${b.x.toFixed(0)},${b.z.toFixed(0)}) ${m2(b.n)}`).join(' · ')); }
}
{ // ---- bina ----
  const D = zemin.yolYuzey, yd = SAHNE.yolDizini(W.cizilen), tasit = (q) => q.sinif !== 'yaya', L = [];
  sehir.binalar.forEach((b, i) => { const p = b.p; if (!(p?.length >= 6)) return; let en = 0, yer = null, uz = 0; for (let k = 0; k < p.length; k += 2) { const ax = p[k], az = p[k + 1], bx = p[(k + 2) % p.length], bz = p[(k + 3) % p.length], l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(l / 0.25)); for (let q = 0; q < n; q++) { const x = ax + ((bx - ax) * q) / n, z = az + ((bz - az) * q) / n; if (D.y(x, z) === null && zemin.kopruY(x, z) === null) continue; const d = -yd.mesafe(x, z, tasit); if (d > 0.02) { uz += l / n; if (d > en) { en = d; yer = [x, z]; } } } } if (yer) L.push([en, uz, b.id ?? 'i' + i, yer, b.ozel ? 'özel' : b.tur ?? '']); });
  L.sort((a, b) => b[0] - a[0]); const G = (e) => L.filter((q) => q[0] > e).length; if (G(0.1)) kusur.push(`yola giren bina ${G(0.1)}`); console.log(`bina   ${sehir.binalar.length} bina, yola değen ${L.length} · 0,1 m'den çok giren ${G(0.1)}, 0,3 m ${G(0.3)}, 1 m ${G(1)}`); if (yaz) console.log(L.slice(0, 40).map((q) => `${q[2]} ${q[0].toFixed(2)}m/${q[1].toFixed(1)}m (${q[3].map((v) => v.toFixed(1))}) ${q[4]}`).join(' · '));
}
console.log(kusur.length ? `KUSUR  ${kusur.join(' · ')}` : 'tamam'); process.exit(kusur.length ? 1 : 0);
