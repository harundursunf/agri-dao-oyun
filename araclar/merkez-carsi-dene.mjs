// Ağrı Merkez yürüme çarşısı (ornek/merkez-carsi.js), tarayıcısız ve sunucusuz, birkaç saniye.
//   node araclar/merkez-carsi-dene.mjs            bütçe, bozuk/ters yüz, eksen, binaya/meydana/yola giren eşya, dükkân kapıları, açık yürüme yolu, dubalar (araba geçmez, yürüyen geçer), veri
//   node araclar/merkez-carsi-dene.mjs --liste    eşyaların yeri ve dükkânların iş kolu sırası da yazılır
import fs from 'node:fs'; import path from 'node:path';
const KOK = path.join(import.meta.dirname, '..'), V = path.join(KOK, 'ornek/veri/merkez/'), oku = (f) => JSON.parse(fs.readFileSync(V + f, 'utf8')), liste = process.argv.includes('--liste');
const sahte = () => new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'data' ? new Uint8ClampedArray(4) : sahte()), set: () => true, apply: () => sahte() });
globalThis.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => sahte() }), createElementNS: () => ({ style: {} }) };
const M = await import('../ornek/merkez-carsi.js'), { mahalleVeriHazirla } = await import('../ornek/mahalle.js'), { caddeVeri } = await import('../ornek/ilce-cadde.js'), { merkezCamiVeri, merkezCamiBos } = await import('../ornek/merkez-camiler.js');
const { varsayilanTanim, alan, tersCevir } = await import('../ornek/bina.js'), { binaDizini, yolDizini } = await import('../ornek/sahne.js'), { Surus, AraziSurus } = await import('../ornek/surus.js'), { carsiYer: yer, carsiSv: sv, dubaYer, DUBA, ESYA, TABAN, ORTA, CARSI_BOY } = M;
let sorun = 0; const hata = (s) => { sorun++; console.log('SORUN', s); }, y1 = (v) => v.toFixed(1);

// ---- veri: oyundaki sıra (mahalle, bulvar, camiler, çarşı) ----
const S = oku('sehir.json'); mahalleVeriHazirla(S, {}, [...oku('mahalle/liste.json'), 'sinirlar'].map((a) => oku(`mahalle/${a}.json`))); caddeVeri(S, oku('cadde.json')); merkezCamiVeri(S);
const agac0 = S.mahalleAgac?.length ?? 0, n1 = M.carsiVeri(S), n2 = M.carsiVeri(S), dizin = binaDizini(S.binalar), yd = yolDizini(S.yollar);
console.log('veri: iş kolu yazılan bina', n1, '· ikinci çağrı', n2, '· boş veri', M.carsiVeri({}), M.carsiVeri(undefined), '· ağaç', agac0, '→', S.mahalleAgac.length); if (n1 < 25 || n2) hata('veri');
const yol = S.yollar.find((y) => y.s === 'yaya' && y.ad === 'Cumhuriyet Caddesi'); if (!yol) hata('yaya caddesi veride yok');
{ let en = 0; for (let i = 0; i < yol.p.length; i += 2) en = Math.max(en, Math.abs(sv(yol.p[i], yol.p[i + 1])[1])); const uc = Math.hypot(yol.p[0] - M.EKSEN[0], yol.p[1] - M.EKSEN[1]) + Math.hypot(yol.p.at(-2) - M.EKSEN.at(-2), yol.p.at(-1) - M.EKSEN.at(-1)); console.log('eksen: boy', y1(CARSI_BOY), 'm, genişlik', yol.g, '· veriden sapma', en.toFixed(2), 'uçlar', uc.toFixed(2), 'm'); if (en > 0.2 || uc > 0.4) hata('eksen veriyle uyuşmuyor'); }

// ---- arazi, kurulum, yüzler ----
const m = oku('meta.json').yakin, b = fs.readFileSync(V + 'yakin.bin'), H = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const zy = (x, z) => { const a = (x - m.x0) / m.dx, c = (z - m.z0) / m.dz, i = Math.floor(a), j = Math.floor(c), u = a - i, w = c - j, k = j * m.nx + i; return (H[k] * (1 - u) + H[k + 1] * u) * (1 - w) + (H[k + m.nx] * (1 - u) + H[k + m.nx + 1] * u) * w; };
const zeminKur = () => ({ y: zy, yuzeyY: (x, z) => zy(x, z) + (yd.mesafe(x, z) < 0 ? 0.52 : 0), yolYuzey: { y: (x, z) => (yd.mesafe(x, z) < 0 ? zy(x, z) + 0.48 : null) }, engelMi: () => false, yayaMi: yd.yaya }); let K = null, zemin = null;
for (const [ad, o, SINIR] of [['masaüstü', {}, [8, 40000]], ['telefon', { mobil: true }, [6, 12000]], ['süs ışıklı', { susIsik: true }, [8, 45000]]]) {
  const Z = zeminKur(), t0 = performance.now(), k = M.carsiKur(Z, o); k.geceAyarla(1); k.geceAyarla(0); console.log(ad.padEnd(10), k.sayi.cizim, 'çizim', k.sayi.ucgen, 'üçgen', JSON.stringify(k.sayi.parca), Math.round(performance.now() - t0), 'ms'); if (k.sayi.cizim > SINIR[0] || k.sayi.ucgen > SINIR[1]) hata('bütçe aşıldı: ' + ad); if (ad === 'masaüstü') { K = k; zemin = Z; }
  for (const c of k.grup.children) { const g = c.geometry, p = g.attributes.position.array, n = g.attributes.normal.array, ix = g.index?.array, A = ix ? ix.length : p.length / 3; let nan = 0, ters = 0, sifir = 0; for (const at of Object.values(g.attributes)) for (const v of at.array) if (!Number.isFinite(v)) nan++;
    for (let i = 0; i < A; i += 3) { const [a, d, e] = [0, 1, 2].map((q) => (ix ? ix[i + q] : i + q) * 3), f = [0, 1, 2].map((q) => p[d + q] - p[a + q]), h = [0, 1, 2].map((q) => p[e + q] - p[a + q]), W = [f[1] * h[2] - f[2] * h[1], f[2] * h[0] - f[0] * h[2], f[0] * h[1] - f[1] * h[0]], L = Math.hypot(...W); if (L < 1e-9) { sifir++; continue; } const nk = [0, 1, 2].map((q) => n[a + q] + n[d + q] + n[e + q]); if (W[0] * nk[0] + W[1] * nk[1] + W[2] * nk[2] < 0) ters++; }
    if (nan || ters || sifir > A / 300) hata(`${ad} ${c.name}: bozuk ${nan}, ters ${ters}, sıfır alan ${sifir} / ${A / 3}`); }
}

// ---- eşyaların yeri ----
const kose = (e, pay = 0) => { const P = []; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) { const a = (i / 4) * (e.a + pay), c = (j / 4) * (e.b + pay); P.push([e.x + a * e.c + c * e.n, e.z - a * e.n + c * e.c]); } return P; }, ad = (e) => `${e.tur} s ${y1(e.s)} v ${y1(e.v)}`, icinde = (e, x, z, pay = 0) => Math.abs((x - e.x) * e.c - (z - e.z) * e.n) < e.a + pay && Math.abs((x - e.x) * e.n + (z - e.z) * e.c) < e.b + pay;
if (K.engel.length !== ESYA.length + DUBA.reduce((t, d) => t + d.v.length, 0)) hata('kurulmayan eşya var');
for (const e of K.engel) {
  const P = kose(e); if (P.some((q) => dizin.icinde(...q))) hata('binaya giriyor: ' + ad(e)); if (P.some((q) => merkezCamiBos(...q))) hata('cami meydanında: ' + ad(e)); const d = Math.min(...P.map((q) => yd.mesafe(...q, (y) => y.sinif !== 'yaya'))); if (d < 0) hata(`araba yolunda (${d.toFixed(2)} m): ` + ad(e));
  if (kose(e, 0.55).some(([x, z]) => Math.abs(x - 164.4) < 0.9 && Math.abs(z - 57.3) < 0.9)) hata('simit arabasına giriyor: ' + ad(e)); for (const a of S.mahalleAgac) if (Math.hypot(a[0] - e.x, a[1] - e.z) < 0.3 + Math.hypot(e.a, e.b)) hata('ağaca giriyor: ' + ad(e));
  for (const f of K.engel) if (f !== e && kose(e).some((q) => icinde(f, ...q, -0.02))) hata(`iç içe: ${ad(e)} ile ${ad(f)}`);
  let duvar = 9; for (let d = 0; d < duvar; d += 0.05) if (dizin.icinde(e.x - e.n * (e.b + d), e.z - e.c * (e.b + d))) duvar = d; e.duvar = duvar; // eşyanın arkasındaki duvar
  if (liste && !['kara', 'celik'].includes(e.tur)) console.log('   ', ad(e).padEnd(28), y1(e.x), y1(e.z), Math.abs(e.v) < 3 ? '' : 'arkası duvara ' + (duvar < 9 ? duvar.toFixed(2) : '—'));
}
{ const [x, z] = S.mahalleAgac.at(-1); let d = 9; for (let a = 0; a < 6.28; a += 0.1) for (let r = 0; r < d; r += 0.1) if (dizin.icinde(x + Math.cos(a) * r, z + Math.sin(a) * r)) d = r; const y = yd.mesafe(x, z); console.log('ağaç: duvara', y1(d), 'm, yol kenarına', y1(y), 'm'); if (d < 1 || y < 0.6) hata('ağacın yeri dar'); }

// her köşe noktası kendi eşyasının tabanında mı (direğin kolları 2,2 m); yere gömülen ya da havada kalan eşya var mı
{ let disari = 0, alcak = 9; const dip = new Map(K.engel.map((e) => [e, 9])), P = K.grup.position; for (const c of K.grup.children) { const p = c.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + P.x, y = p.getY(i) + P.y, z = p.getZ(i) + P.z; let ev = null; for (const e of K.engel) if (Math.abs(e.x - x) < 3 && Math.abs(e.z - z) < 3 && (e.tur === 'direk' && y > e.y + 4 ? Math.hypot(e.x - x, e.z - z) < 2.2 : icinde(e, x, z, e.tur === 'celik' || e.tur === 'kara' ? 0.07 : 0.06))) { ev = e; dip.set(e, Math.min(dip.get(e), y - e.y)); } if (!ev && disari++ < 5) console.log('    dışarıda', c.name, y1(x), y1(z), 'yerden', y1(y - zy(x, z))); } }
  for (const [e, d] of dip) { alcak = Math.min(alcak, d); if (Math.abs(d) > 0.04) hata(`yere oturmuyor (${d.toFixed(2)} m): ` + ad(e)); } console.log('tabanının dışına taşan nokta', disari, '· en alçak nokta', alcak.toFixed(3), 'm'); if (disari) hata('parça eşyanın dışında'); }

// ---- dükkân kapıları: bina.js vitrin bölmesinde kapı, bölmenin ilk 1,08 m'si; önünde 1,2 m boş kalır ----
const kapi = []; for (const q of S.binalar) {
  if ((!q.mahalle && !q.ek) || Math.hypot(q.p[0] - 190, q.p[1] + 25) > 190) continue; const T = Object.assign(varsayilanTanim(q), q.ek); if (!T.dukkan) continue; const ters = alan(q.p) > 0, p = ters ? tersCevir(q.p) : q.p, n = p.length;
  for (let i = 0; i < n; i += 2) { const j = (i + 2) % n, k = ters ? (n - 4 - i + n) % n : i; if (Array.isArray(T.onYuz) && !T.onYuz.includes(k / 2)) continue; const L = Math.hypot(p[j] - p[i], p[j + 1] - p[i + 1]); if (L < 2.5) continue; const ex = (p[j] - p[i]) / L, ez = (p[j + 1] - p[i + 1]) / L, c = Math.max(1, Math.round((L - 0.6) / 4)), w = (L - 0.6) / c, W = w - 0.3, g = Math.min(1.08, W * 0.48);
    for (let u = 0; u < c; u++) { const o = 0.3 + u * w + 0.15 + g / 2, x = p[i] + ex * o, z = p[i + 1] + ez * o, [s, v] = sv(x, z); if (Math.abs(v) > 12 || s < 1 || s > CARSI_BOY - 1) continue; const yon = dizin.icinde(x + ez * 0.3, z - ex * 0.3) ? -1 : 1; kapi.push({ s, v, x, z, ex, ez, nx: ez * yon, nz: -ex * yon, g }); } }
}
{ let kapali = 0; for (const k of kapi) for (const e of K.engel) { let k2 = false; for (let a = -k.g / 2; a <= k.g / 2; a += 0.1) for (let d = 0.1; d < 1.2; d += 0.1) if (icinde(e, k.x + k.ex * a + k.nx * d, k.z + k.ez * a + k.nz * d)) k2 = true; if (k2) { kapali++; hata(`kapı kapalı (s ${y1(k.s)} v ${y1(k.v)}): ${ad(e)}`); } } console.log('dükkân kapısı', kapi.length, '· önü kapalı', kapali); }

// ---- açık yürüme yolu: dubalar dışında her s'de kesintisiz en az 4 m; yayaların şeritleri (0, ±3,5) boş ----
const sabit = K.engel.filter((e) => !['celik', 'kara'].includes(e.tur)), dolu = (x, z, L = K.engel) => dizin.icinde(x, z) || merkezCamiBos(x, z) || L.some((e) => icinde(e, x, z)); let dar = [99, 0], serit = 0;
for (let s = 1; s < CARSI_BOY - 1; s += 0.25) {
  let en = 0, bas = null; for (let v = -4.5; v <= 4.51; v += 0.1) { const q = yer(s, v); if (dolu(q.x, q.z, sabit)) bas = null; else { bas ??= v; en = Math.max(en, v - bas); } } if (en < dar[0]) dar = [en, s];
  for (const v of [0, 3.5, -3.5]) for (const k of [-0.4, 0, 0.4]) { const q = yer(s, v + k); if (dolu(q.x, q.z)) { serit++; if (serit < 6) hata(`yaya şeridi ${v} kapalı, s ${y1(s)}`); } }
}
console.log('en dar açık yürüme yolu', dar[0].toFixed(1), 'm (s', y1(dar[1]) + ') · yaya şeridinde kapalı nokta', serit); if (dar[0] < 4) hata('ortada 4 m yok');

// ---- dubalar ----
for (const D of DUBA) {
  const r = TABAN[D.tur][0], v = [...D.v].sort((a, c) => a - c), ara = v.slice(1).map((q, i) => q - v[i] - 2 * r), uc = [-1, 1].map((y) => { const k = y < 0 ? v[0] : v.at(-1); for (let d = 0; d < 12; d += 0.05) { const q = dubaYer(D, k + y * d), i = dubaYer(D, k + y * d, D.ic * 0.8); if (dizin.icinde(q.x, q.z)) return d - r; if (merkezCamiBos(i.x, i.z)) return -(d - r); } return Infinity; }); // eksi: cami meydanı
  console.log(D.ad.padEnd(20), D.v.length, 'duba, ara', Math.min(...ara).toFixed(2), '…', Math.max(...ara).toFixed(2), 'm; uçtan duvara', uc.map((q) => (q < 0 ? `${(-q).toFixed(2)} (meydan)` : q.toFixed(2))).join(' / '), 'm'); if (Math.min(...ara) < 0.9) hata('yürüyen sığmaz: ' + D.ad); if (Math.max(...ara, ...uc.map(Math.abs)) > 1.56) hata('araba sığar: ' + D.ad);
}
// yürüyen (0,3 m yarıçap) her dizinin iki yanı arasında geçebilir mi, araba (burnunun üç noktası) geçemez mi; sayım ızgarayla
for (const D of DUBA) { const [v0, v1] = D.sinir; let yuru = 0, araba = 0; for (let v = v0 + 0.8; v < v1 - 0.8; v += 0.05) { let y = true, a = true; for (let d = -1.2; d <= 1.6; d += 0.1) { for (const [w, L] of [[0.3, 0], [0.78, 1]]) for (const k of [-w, 0, w]) { const q = dubaYer(D, v + k, d * D.ic), kap = K.engel.some((e) => icinde(e, q.x, q.z)) || dizin.icinde(q.x, q.z) || (L && k === 0 && K.seritte(q.x, q.z)); if (kap) { if (L) a = false; else y = false; } } } if (y) yuru++; if (a) araba++; } console.log('  ', D.ad.padEnd(20), 'yürüyenin geçebildiği hat', yuru, '· arabanın', araba); if (!yuru) hata('yürüyen geçemiyor: ' + D.ad); if (araba) hata('araba hattı açık: ' + D.ad); }

// ---- araba: her ağza yedi ayrı yerden tam gaz. Karşılaştırma: aynı sürüş çarşı kurulmadan (yaya yolu engeli de yokken) içeri girmeli ----
for (const [adi, Sinif] of [['araba', Surus], ['4x4', AraziSurus]]) for (const kip of ['dubalı', 'yalnız yaya yolu', 'engelsiz']) {
  let giren = 0, n = 0; const yerler = [];
  for (const D of DUBA) { const [v0, v1] = D.sinir; for (let i = 0; i < 7; i++) {
    const v = v0 + 1.3 + ((v1 - v0 - 2.6) * i) / 6, P = dubaYer(D, v, -D.ic * 4.5), Q = dubaYer(D, v), l = Math.hypot(Q.x - P.x, Q.z - P.z); if (dizin.icinde(P.x, P.z)) continue;
    const Z = { y: () => 0, yolY: () => 0, yuzeyY: () => 0, zeminTuru: () => 'asfalt', camur: () => 0, icinde: () => true, hava: { kar: 0, islaklik: 0 } }, icM = (x, z) => { const [s, w] = sv(x, z); return (s - D.s) * D.ic > 3 && (s - D.s) * D.ic < 60 && Math.abs(w) < 9; }; if (kip === 'dubalı') { Z.engelMi = zemin.engelMi; Z.yayaMi = (x, z) => zemin.yayaMi(x, z) && Math.hypot(x - P.x, z - P.z) > 2.6; } else if (kip !== 'engelsiz') Z.yayaMi = (x, z) => yd.yaya(x, z) && Math.hypot(x - P.x, z - P.z) > 2.6;
    const a = new Sinif(Z, dizin, { x: P.x, z: P.z, yon: Math.atan2((Q.x - P.x) / l, (Q.z - P.z) / l) }); if (a.oz && Sinif === AraziSurus) a.oz.R = 0.47; a.sifirla?.(); let g = false; for (let t = 0; t < 6 && !g; t += 1 / 60) { a.guncelle(1 / 60, { gaz: true }); g = icM(a.x, a.z); } n++; if (g) { giren++; yerler.push(`${D.ad} v ${y1(v)}`); }
  } }
  console.log(adi.padEnd(5), kip.padEnd(17), n, 'sürüşten', giren, 'tanesi çarşıya girdi', kip === 'yalnız yaya yolu' ? '(oyunun şimdiki hâli)' : ''); if (kip === 'dubalı' && giren) hata(adi + ' giriyor: ' + yerler.join('; ')); if (kip === 'engelsiz' && giren < n * 0.8) hata('karşılaştırma sürüşü içeri girmedi, deneme geçersiz: ' + giren + '/' + n);
}
// yan aralıklar: araba 0,8 m yarıçaplı yuvarlak sayılıp dışarıdan taşırılır; dükkân önü şeridine (4,5 < |v| < 6,9) nereden ulaşıyor?
{ const A = 0.4, x0 = 60, z0 = -230, nx = 620, nz = 940, kap = new Uint8Array(nx * nz), gor = new Uint8Array(nx * nz); for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * A, z = z0 + j * A; if (dizin.icinde(x, z) || merkezCamiBos(x, z) || zemin.engelMi(x, z) || zemin.yayaMi(x, z)) kap[j * nx + i] = 1; }
  const acik = (i, j) => { for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (a * a + c * c <= 4 && kap[(j + c) * nx + i + a]) return false; return true; }, Q = []; for (let j = 3; j < nz - 3; j++) for (let i = 3; i < nx - 3; i++) { const x = x0 + i * A, z = z0 + j * A; if (yd.mesafe(x, z, (y) => y.sinif !== 'yaya') < -1.5 && acik(i, j)) { gor[j * nx + i] = 1; Q.push([i, j]); } }
  while (Q.length) { const [i, j] = Q.pop(); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, w = j + c, k = w * nx + u; if (u < 3 || w < 3 || u >= nx - 3 || w >= nz - 3 || gor[k] || !acik(u, w)) continue; gor[k] = 1; Q.push([u, w]); } }
  const R = {}; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (gor[j * nx + i]) { const [s, v] = sv(x0 + i * A, z0 + j * A); if (s > 13 && s < 253 && (s < 103 || s > 120) && Math.abs(v) < 6.9) { const k = (v > 0 ? 'D' : 'B') + Math.floor(s / 5) * 5; R[k] = (R[k] ?? 0) + 1; } } console.log('yan aralıktan arabanın ulaştığı dükkân önü (5 m dilim: hücre)', JSON.stringify(R)); if (Object.keys(R).length) hata('araba bina arasından sızıyor'); }
if (liste) { const D = S.binalar.filter((q) => q.ek?.dukkanlar && Math.abs(sv(q.p[0], q.p[1])[1]) < 40 && q.ek.caddeTabela).map((q) => { const [s, v] = sv(q.p.filter((_, i) => i % 2 === 0).reduce((a, c) => a + c, 0) / (q.p.length / 2), q.p.filter((_, i) => i % 2).reduce((a, c) => a + c, 0) / (q.p.length / 2)); return [v > 0 ? 'D' : 'B', s, q.id, q.ek.dukkanlar.join(', '), q.ek.tente ? 'tente ' + q.ek.tenteRenk : '']; }).sort((a, c) => a[0].localeCompare(c[0]) || a[1] - c[1]); for (const d of D) console.log('   ', d[0], y1(d[1]), ...d.slice(2)); }
console.log('lamba', K.grup.userData.lambalar.length, sorun ? `· TOPLAM ${sorun} sorun` : '· TOPLAM: sorun yok'); process.exit(sorun ? 1 : 0);
