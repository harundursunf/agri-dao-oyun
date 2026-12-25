// Diyadin'in özel yapıları (ornek/diyadin-*.js) yere oturuyor mu: tarayıcısız, ~20 sn.
//   node araclar/diyadin-yapi-denetle.mjs [yapı adı parçası …]     MOBIL=1 telefon hâli · N=20 satır sayısı
// Her yapının çizilen üçgenleri oyunun gerçek yerine konur; bakılan:
//   havada  : yere ya da yere değen bir parçaya dokunmayan parça (en alçak noktası yerden kaç m yukarıda)
//   gömülü  : boyunun yarısından çoğu toprağın altında kalan alçak parça (0,3–4 m)
//   yolda   : araba yolunun üstünde, yerden 0,35–2,6 m yüksekte duran parça (köprü ve döşeme sayılmaz)
//   evde    : kasaba ya da köy evinin tabanı içinde kalan parça
//   batar   : çizilen yer, yürünen/sürülen yüzeyden 15 cm'den çok yukarıda (ayak, teker gömülür) · boşlukta: çizilen yer 15 cm'den çok aşağıda (havada yürünür)
//   geçilir : gözle görülen gövde (0,35–1,5 m yüksekte, hücrenin yarısından dolu) var, oyuncu içinden geçiyor
//   görünmez: engelin sınırında, çevresinde (0,8 m) yerden 20 cm yüksek hiçbir şey çizilmemiş (su kıyısı ve uçurum başı da buraya düşer; m: yanındaki düşüş)
const { dunyaKurNode } = await import('./diyadin-dunya.mjs');
const SUZ = process.argv.slice(2), N = +(process.env.N ?? 12), D = await dunyaKurNode({ mobil: !!process.env.MOBIL }), { V, THREE, zemin, dizin, sahne, gruplar, temiz } = D;
if (D.hatalar.length) console.log('uyarılar:', [...new Set(D.hatalar)].slice(0, 6).join(' · '));
const Yer = (x, z) => temiz.yuzeyY.call(zemin, x, z), Yh = (x, z) => zemin.yuzeyY(x, z), bir = (v) => v.toFixed(1), arabaYol = V.arabaYol, evler = D.S.binaDizini(V.sehir.binalar.filter((b) => !b.ozel && b.p?.length >= 6)); // evler: genel çizilen kasaba evleri (yapının kendi tabanı sayılmaz)
let kusur = 0;
const buyuk = (m, x, z, h) => { const k = `${Math.floor(x / 6)},${Math.floor(z / 6)}`, e = m.get(k); if (!e) m.set(k, { x, z, h, n: 1 }); else { e.n++; if (h > e.h) Object.assign(e, { h, x, z }); } };
const mList = (m, en = 4) => [...m.values()].filter((e) => e.n >= en).sort((a, b) => b.n - a.n).map((e) => `${bir(e.x)},${bir(e.z)} (${e.n} nokta, ${e.h.toFixed(2)} m)`), engel = (x, z) => dizin.icinde(x, z) || !!zemin.engelMi?.(x, z);
// oyunun genel çizimi: kasaba ağı (yapıların indirdiği düğümlerle), yol kaplaması; kasaba dışında köylerin görünen yüzeyi
const IZ = zemin.yakin, ALC = V.sehir.araziAlcalt ?? [], inikK = new Map(), inik = (i, j) => { const k = j * IZ.nx + i; let v = inikK.get(k); if (v === undefined) { const x = IZ.x0 + i * IZ.dx, z = IZ.z0 + j * IZ.dz; v = 0; for (const b of ALC) if (x >= b.x0 + IZ.dx && x <= b.x1 - IZ.dx && z >= b.z0 + IZ.dx && z <= b.z1 - IZ.dx) v = Math.max(v, b.dus ?? 30); inikK.set(k, v); } return v; };
function genelCizim(x, z) {
  if (!IZ.icinde(x, z)) return (temiz.gorunurY ?? temiz.yuzeyY).call(zemin, x, z);
  const a = (x - IZ.x0) / IZ.dx, b = (z - IZ.z0) / IZ.dz, i = Math.floor(a), j = Math.floor(b), p = a - i, q = b - j, A = inik(i, j), B = inik(i + 1, j), C = inik(i, j + 1), E = inik(i + 1, j + 1), ag = temiz.y.call(zemin, x, z) - (p + q <= 1 ? A + (B - A) * p + (C - A) * q : E + (C - E) * (1 - p) + (B - E) * (1 - q));
  const yol = zemin.kopruY(x, z) ?? zemin.yolYuzey?.y(x, z); if (yol !== null && yol !== undefined) return Math.max(ag, yol);
  const u = temiz.yuzeyY.call(zemin, x, z), h = temiz.y.call(zemin, x, z); return u - h > 0.3 ? Math.max(ag, u) : ag; // kaldırım döşemesi
}
for (const [ad, grup] of gruplar) {
  if (SUZ.length && !SUZ.some((s) => ad.includes(s))) continue;
  // ---- üçgenler: dünya konumu; parçalar ortak köşeyle birleşir ----
  const T = []; let agNo = 0; const agAd = [];
  grup.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position || o.userData.denetleme === false) return;
    const P = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : P.count, r = o.geometry.drawRange, son = Math.min(n, r.start + (Number.isFinite(r.count) ? r.count : n)), m = new THREE.Matrix4(), v = new THREE.Vector3();
    agAd.push(o.name || '?'); const no = agNo++;
    for (let q = 0; q < (o.isInstancedMesh ? o.count : 1); q++) {
      if (o.isInstancedMesh) { o.getMatrixAt(q, m); m.premultiply(o.matrixWorld); } else m.copy(o.matrixWorld);
      for (let i = r.start; i + 2 < son; i += 3) { const t = new Float64Array(10); for (let k = 0; k < 3; k++) { v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m); t[k * 3] = v.x; t[k * 3 + 1] = v.y; t[k * 3 + 2] = v.z; } t[9] = no; T.push(t); }
    }
  });
  if (!T.length) { console.log(`\n${ad}: çizilmiş üçgen yok`); continue; }
  const bag = new Int32Array(T.length).map((_, i) => i), bul = (i) => { while (bag[i] !== i) { bag[i] = bag[bag[i]]; i = bag[i]; } return i; }, kose = new Map();
  T.forEach((t, i) => { for (let k = 0; k < 3; k++) { const a = `${Math.round(t[k * 3] * 200)},${Math.round(t[k * 3 + 1] * 200)},${Math.round(t[k * 3 + 2] * 200)}`, e = kose.get(a); if (e === undefined) kose.set(a, i); else bag[bul(i)] = bul(e); } });
  const parca = new Map(); T.forEach((t, i) => { const k = bul(i); let p = parca.get(k); if (!p) parca.set(k, (p = { t: [], x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9, alt: 1e9, ustte: -1e9, ag: t[9] })); p.t.push(i); for (let q = 0; q < 3; q++) { const x = t[q * 3], y = t[q * 3 + 1], z = t[q * 3 + 2], h = y - Yer(x, z); p.x0 = Math.min(p.x0, x); p.x1 = Math.max(p.x1, x); p.y0 = Math.min(p.y0, y); p.y1 = Math.max(p.y1, y); p.z0 = Math.min(p.z0, z); p.z1 = Math.max(p.z1, z); p.alt = Math.min(p.alt, h); p.ustte = Math.max(p.ustte, h); } });
  const L = [...parca.values()], yaz = (baslik, S) => { if (!S.length) return; kusur += S.length; console.log(`  ${baslik} ${S.length}: ` + S.slice(0, N).join(' · ')); };
  const evDuvari = (p) => { for (const q of p.t) { const t = T[q]; for (let k = 0; k < 9; k += 3) { const x = t[k], z = t[k + 2]; if (evler.icinde(x, z)) return true; const e = evler.enYakinKenar(x, z, 0.45); if (e) return true; } } return false; }; // tabela, sundurma: kasaba evinin duvarında durur
  // ---- havada: yere değenlerden başlayıp dokunan parçalara yayılır (üçgen kutuları 6 cm payla) ----
  const HK = 1.5, kova = new Map(), anah = (a, b, c) => a * 73856093 ^ b * 19349663 ^ c * 83492791, PAY = 0.06, kutu = (t) => [Math.min(t[0], t[3], t[6]) - PAY, Math.min(t[1], t[4], t[7]) - PAY, Math.min(t[2], t[5], t[8]) - PAY, Math.max(t[0], t[3], t[6]) + PAY, Math.max(t[1], t[4], t[7]) + PAY, Math.max(t[2], t[5], t[8]) + PAY];
  const B = T.map(kutu), pNo = new Int32Array(T.length); L.forEach((p, i) => { for (const q of p.t) pNo[q] = i; });
  const gez = (b, f) => { for (let a = Math.floor(b[0] / HK); a <= Math.floor(b[3] / HK); a++) for (let c = Math.floor(b[1] / HK); c <= Math.floor(b[4] / HK); c++) for (let e = Math.floor(b[2] / HK); e <= Math.floor(b[5] / HK); e++) f(anah(a, c, e)); };
  B.forEach((b, i) => gez(b, (k) => { let l = kova.get(k); if (!l) kova.set(k, (l = [])); l.push(i); }));
  const destek = new Uint8Array(L.length), sira = []; L.forEach((p, i) => { if (p.alt < 0.12 || evDuvari(p)) { destek[i] = 1; sira.push(i); } });
  while (sira.length) { const p = L[sira.pop()]; for (const q of p.t) { const b = B[q]; gez(b, (k) => { for (const w of kova.get(k) ?? []) { const n = pNo[w]; if (destek[n]) continue; const c = B[w]; if (b[0] <= c[3] && b[3] >= c[0] && b[1] <= c[4] && b[4] >= c[1] && b[2] <= c[5] && b[5] >= c[2]) { destek[n] = 1; sira.push(n); } } }); } }
  const yerYaz = (p) => `${bir((p.x0 + p.x1) / 2)},${bir((p.z0 + p.z1) / 2)} (${bir(p.x1 - p.x0)}×${bir(p.y1 - p.y0)}×${bir(p.z1 - p.z0)} m, ${agAd[p.ag]})`;
  console.log(`\n${ad}: ${T.length} üçgen, ${L.length} parça`);
  yaz('havada', L.filter((p, i) => !destek[i]).sort((a, b) => b.alt - a.alt).map((p) => `+${p.alt.toFixed(2)} m ${yerYaz(p)}`));
  // ---- gömülü ----
  yaz('gömülü', L.filter((p) => { const boy = p.y1 - p.y0; return boy > 0.3 && boy < 4 && p.ustte < boy * 0.45 && p.ustte > -3 && Math.max(p.x1 - p.x0, p.z1 - p.z0) < 12; }).sort((a, b) => a.ustte - b.ustte).map((p) => `üstü ${p.ustte.toFixed(2)} m ${yerYaz(p)}`));
  // ---- çizilen yer ile basılan yer ----
  { let gx0 = 1e9, gx1 = -1e9, gz0 = 1e9, gz1 = -1e9; for (const p of L) { gx0 = Math.min(gx0, p.x0); gx1 = Math.max(gx1, p.x1); gz0 = Math.min(gz0, p.z0); gz1 = Math.max(gz1, p.z1); } const genis = (gx1 - gx0) * (gz1 - gz0) > 4e6, C = genis ? 1 : 0.5, yk = new Map(), yakinMi = (x, z) => { if (!genis) return true; const a = Math.floor(x / 16), b = Math.floor(z / 16), k = a * 65536 + b; let v = yk.get(k); if (v === undefined) yk.set(k, (v = arabaYol.mesafe(a * 16 + 8, b * 16 + 8) < 22 || (x > -720 && x < -380 && z > 60 && z < 320))); return v; }, yer = new Map(), an = (i, j) => (i + 524288) * 1048576 + (j + 524288);
    for (const t of T) { const ux = t[3] - t[0], uy = t[4] - t[1], uz = t[5] - t[2], vx = t[6] - t[0], vy = t[7] - t[1], vz = t[8] - t[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz); if (!(l > 1e-6) || Math.abs(ny) / l < 0.6 || agAd[t[9]].includes('_ot')) continue; const d = ux * vz - uz * vx; if (Math.abs(d) < 1e-9) continue;
      for (let i = Math.ceil((Math.min(t[0], t[3], t[6])) / C); i <= Math.max(t[0], t[3], t[6]) / C; i++) for (let j = Math.ceil(Math.min(t[2], t[5], t[8]) / C); j <= Math.max(t[2], t[5], t[8]) / C; j++) { const x = i * C - t[0], z = j * C - t[2], a = (x * vz - z * vx) / d, b = (ux * z - uz * x) / d; if (a < 0 || b < 0 || a + b > 1 || !yakinMi(i * C, j * C)) continue; const y = t[1] + uy * a + vy * b, k = an(i, j), h = Yh(i * C, j * C); if (y > h + 0.9 || y < h - 3) continue; const e = yer.get(k); if (e === undefined || y > e) yer.set(k, y); } }
    const bat = new Map(), bos = new Map(), batY = new Map(), bosY = new Map();
    for (const [k, y] of yer) { const i = Math.floor(k / 1048576), x = (i - 524288) * C, z = (k - i * 1048576 - 524288) * C; if (engel(x, z) || evler.icinde(x, z)) continue; const h = Yh(x, z), ciz = Math.max(y, genelCizim(x, z)), f = ciz - h, yol = arabaYol.mesafe(x, z) < 0; if (f > 0.15) buyuk(yol ? batY : bat, x, z, f); else if (f < -0.15) buyuk(yol ? bosY : bos, x, z, -f); }
    yaz('YOLDA batar', mList(batY, 2)); yaz('YOLDA boşlukta', mList(bosY, 2)); yaz('batar', mList(bat, 3)); yaz('boşlukta', mList(bos, 3)); }
  // ---- hücre taraması ----
  const hz = (k) => { const a = Math.round(k / 1048576), b = k - a * 1048576; return [(a + 0.5) * H, (b + 0.5) * H]; };
  const H = 0.25, dolu = new Map(), hk = (x, z) => Math.floor(x / H) * 1048576 + Math.floor(z / H), yolda = new Map(), evde = new Map(), her = new Set(), v = [0, 0, 0];
  const sahip = new Map(), yerK = new Map(), yolK = new Map(), evK = new Map(), al = (m, k, f) => { let q = m.get(k); if (q === undefined) m.set(k, (q = f())); return q; }; // hücre başına bir sorgu
  for (let ti = 0; ti < T.length; ti++) { const t = T[ti];
    const yMin = Math.min(t[1], t[4], t[7]), yMax = Math.max(t[1], t[4], t[7]), yo = Yer((t[0] + t[3] + t[6]) / 3, (t[2] + t[5] + t[8]) / 3), a = Math.hypot(t[3] - t[0], t[4] - t[1], t[5] - t[2]), b = Math.hypot(t[6] - t[0], t[7] - t[1], t[8] - t[2]); if (yMin > yo + 7 + (a + b) * 0.3 || yMax < yo - 1 - (a + b) * 0.3) continue;
    if ([0, 3, 6].every((k) => { const h = t[k + 1] - Yh(t[k], t[k + 2]); return h > -1.5 && h < 0.3; })) continue; // yere serili örtü (taban, döşeme, su)
    const n = Math.max(1, Math.ceil(a / 0.2)), m = Math.max(1, Math.ceil(b / 0.2)); if (n * m > 40000) continue;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const p = i / n, q = j / m; if (p + q > 1.0001) continue; for (let k = 0; k < 3; k++) v[k] = t[k] + (t[3 + k] - t[k]) * p + (t[6 + k] - t[k]) * q; const [x, y, z] = v, k = hk(x, z), hy = y - al(yerK, k, () => Yh(x, z)); if (hy > 0.2 && hy < 3) her.add(k);
      if (hy > 0.35 && hy < 1.6) sahip.set(k, pNo[ti]), dolu.set(k, (dolu.get(k) ?? 0) | (1 << Math.min(4, Math.floor((hy - 0.35) / 0.25))));
      if (hy > 0.35 && hy < 2.6 && al(yolK, k, () => arabaYol.mesafe(x, z) < -0.35)) buyuk(yolda, x, z, hy);
      if (hy > 0.2 && hy < 6 && al(evK, k, () => V.koyD.icinde(x, z) || (evler.icinde(x, z) && !evler.enYakinKenar(x, z, 0.4)))) buyuk(evde, x, z, hy); }
  }
  yaz('yolda', mList(yolda)); yaz('evde', mList(evde, 12));
  const gec = new Map(), gor = new Map(), say = (b) => { let n = 0; for (; b; b &= b - 1) n++; return n; };
  for (const [k, b] of dolu) { if (say(b) < 3) continue; const [x, z] = hz(k), g = gec.get(sahip.get(k)) ?? { n: 0, acik: 0, x, z }; if (!gec.has(sahip.get(k))) gec.set(sahip.get(k), g); g.n++; if (![[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].some(([a, c]) => engel(x + a, z + c))) { if (!g.acik++) { g.x = x; g.z = z; } } }
  yaz('geçilir', [...gec].map(([no, g]) => ({ ...g, p: L[no] })).filter((g) => g.acik >= 4 && !agAd[g.p.ag].includes('_ot') && Math.max(g.p.x1 - g.p.x0, g.p.z1 - g.p.z0) > 0.55).sort((a, b) => b.acik - a.acik).map((g) => `${bir(g.x)},${bir(g.z)} ${g.acik}/${g.n} hücre ${yerYaz(g.p)}`));
  // görünmez engel: yalnız yapıların eklediği engel (temiz dünyada yok)
  const kx = new Set(); for (const k of her) { const [x, z] = hz(k); kx.add(`${Math.floor(x / 4)},${Math.floor(z / 4)}`); }
  const gez2 = new Set(); for (const s of kx) { const [a, b] = s.split(',').map(Number); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) gez2.add(`${a + i},${b + j}`); }
  const ek = (x, z) => engel(x, z) && !temiz.engelMi?.call(zemin, x, z) && !V.bina.icinde(x, z) && !V.koyD.icinde(x, z);
  for (const s of gez2) { const [a, b] = s.split(',').map(Number); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const x = a * 4 + (i + 0.5) * 0.5, z = b * 4 + (j + 0.5) * 0.5; if (!ek(x, z) || [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]].every(([u, w]) => engel(x + u, z + w))) continue; // yalnız sınır hücresi
    let g = false; for (let u = -3; u <= 3 && !g; u++) for (let w = -3; w <= 3 && !g; w++) if (her.has(hk(x + u * H, z + w * H))) g = true; if (g) continue; let en = 0; for (const [u, w] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) en = Math.max(en, Yh(x, z) - Yh(x + u, z + w)); buyuk(gor, x, z, en); } }
  yaz('görünmez', mList(gor, 2));
}
// araba yolunun üstünde yapının koyduğu engel ya da yaya alanı (temiz dünyada yok)
{ const m = new Map(), yk = new Map(); for (const y of V.sehir.yollar) { if (y.s === 'yaya') continue; const p = y.p; for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = Math.hypot(dx, dz) || 1, n = Math.ceil(L); for (let q = 0; q <= n; q++) for (const o of [0, y.g / 2 - 1, 1 - y.g / 2]) { const x = p[i - 2] + (dx * q) / n - (dz / L) * o, z = p[i - 1] + (dz * q) / n + (dx / L) * o; if (zemin.engelMi(x, z) && !temiz.engelMi?.call(zemin, x, z)) buyuk(m, x, z, 0); else if (zemin.yayaMi?.(x, z)) buyuk(yk, x, z, 0); } } }
  for (const [b, k] of [['yolda yapı engeli', m], ['yolda yaya alanı', yk]]) { const L = mList(k, 1); console.log(`\n${b} ${L.length}: ${L.slice(0, N).join(' · ')}`); } }
console.log(`\ntoplam ${kusur} bulgu · ${(process.memoryUsage().rss / 1e6).toFixed(0)} MB`); process.exit(0);
