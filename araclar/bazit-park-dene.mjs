// node araclar/bazit-park-dene.mjs — Doğubayazıt çarşı parkı (ornek/bazit-park.js): üçgen ve çizim sayısı, eşya birbirine giriyor mu, yaya batı takından ve
// Kale Sk. açıklığından girip havuza, kamelyalara, oyun parkına varıyor mu, araba içeri girebiliyor mu. Tarayıcısız, birkaç saniye. Görüntü denenmez.
import fs from 'node:fs';
const V = new URL('../ornek/veri/', import.meta.url), oku = (f) => JSON.parse(fs.readFileSync(new URL(f, V)));
globalThis.location ??= new URL('http://x/');
const { bazitParkKur, dunya, parkta, KAMELYA, HAVUZ, TAK, LAMBA, BANK, KABIN, BAZIT_PARK } = await import('../ornek/bazit-park.js'), { MAHALLELER, mahalleVeriHazirla } = await import('../ornek/mahalle.js'), { binaDizini, yolDizini } = await import('../ornek/sahne.js');
const m = oku('meta.json').yakin, b = fs.readFileSync(new URL('yakin.bin', V)), H = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4), sorun = [];
const y = (x, z) => { const i = (x - m.x0) / m.dx, j = (z - m.z0) / m.dz, a = Math.floor(i), c = Math.floor(j), s = i - a, t = j - c, o = (p, q) => H[q * m.nx + p]; return (o(a, c) * (1 - s) + o(a + 1, c) * s) * (1 - t) + (o(a, c + 1) * (1 - s) + o(a + 1, c + 1) * s) * t; };
const sehir = oku('sehir.json'); mahalleVeriHazirla(sehir, {}, [...MAHALLELER, 'sinirlar'].map((a) => oku(`mahalle/${a}.json`))); const dizin = binaDizini(sehir.binalar), yd = yolDizini(sehir.yollar);
for (const [ad, mobil, uSinir] of [['masaüstü', false, 40000], ['telefon', true, 20000]]) {
  const zemin = { y, yuzeyY: y, engelMi: () => false, yayaMi: () => false }, P = bazitParkKur(zemin, { mobil }); console.log(ad, JSON.stringify(P.sayi)); if (P.sayi.ucgen > uSinir) sorun.push(`${ad}: ${P.sayi.ucgen} üçgen (sınır ${uSinir})`); if (P.sayi.cizim > (mobil ? 5 : 10)) sorun.push(`${ad}: ${P.sayi.cizim} çizim`);
  if (mobil) continue;
  // parkın içinde bina ya da araba yolu kalmış mı
  let bina = 0, yol = 0; for (let u = 156.5; u < 266; u += 1) for (let v = -100.8; v < -56.2; v += 1) { const [x, z] = dunya(u, v); if (dizin.icinde(x, z)) bina++; if (yd.mesafe(x, z, (q) => q.sinif !== 'yaya') < 0) yol++; } console.log('park içinde bina', bina, 'm²', '· yol', yol, 'm²'); if (yol) sorun.push('araba yolu parkın içinden geçiyor');
  // yürüme: 0,25 m'lik ızgara, yaya yarıçapı 0,25 m
  const A = 0.25, u0 = 150, v0 = -106, nu = Math.round((270 - u0) / A), nv = Math.round((-50 - v0) / A), bos = new Uint8Array(nu * nv); for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [x, z] = dunya(u0 + i * A, v0 + j * A); bos[j * nu + i] = !dizin.icinde(x, z) && ![[0, 0], [0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].some(([p, q]) => zemin.engelMi(x + p, z + q)) ? 1 : 0; }
  const gez = (u, v) => { const g = new Uint8Array(nu * nv), k = [Math.round((v - v0) / A) * nu + Math.round((u - u0) / A)]; g[k[0]] = 1; for (let i = 0; i < k.length; i++) for (const d of [1, -1, nu, -nu]) { const n = k[i] + d; if (n >= 0 && n < g.length && bos[n] && !g[n]) { g[n] = 1; k.push(n); } } return g; };
  const W = (v) => -100.4 + (v + 99.4) * 0.928, HEDEF = [['havuz başı', HAVUZ[0] - 4, W(HAVUZ[1])], ...KAMELYA.map(([u, v], i) => ['kamelya ' + (i + 1), u, W(v)]), ['yarım daire', 184.6, W(-91)], ['oyun parkı', 248, W(-88)], ['salıncak', 251, W(-72)], ['Kale Sk. çıkışı', 205, -55], ['doğu ucu', 262, W(-70)]];
  // yalnız takın altından: batı kenarının geri kalanı geçici duvar sayılır
  const g = gez(154, W(TAK[1])); for (const [ad, u, v] of HEDEF) if (!g[Math.round((v - v0) / A) * nu + Math.round((u - u0) / A)]) sorun.push('yaya varamıyor: ' + ad); console.log('yaya hedefleri', HEDEF.length, '· yürünebilen', Math.round((g.reduce((a, b) => a + b, 0) * A * A)), 'm²');
  // katı olması gerekenler: ortasından yürünemiyor mu
  const KATI = [['havuz', HAVUZ[0], W(HAVUZ[1])], ['havuz kenarı', HAVUZ[0] - 3, W(HAVUZ[1])], ...[1, -1].map((s) => ['tak ayağı', TAK[0], W(TAK[1]) + s * TAK[2] * 0.95]), ...LAMBA.map(([u, v]) => ['direk', u, W(v)]), ...BANK.map(([u, v]) => ['bank', u, W(v)]), ...KABIN.map(([u, v]) => ['kabin', u, W(v)]), ...KAMELYA.map(([u, v]) => [u, v, u > 230 ? Math.PI / 2 : u < 180 ? 0.35 : 0]).map(([u, v, d]) => ['kamelya ayağı', u + Math.sin(d + Math.PI / 8) * 2.33, W(v) + Math.cos(d + Math.PI / 8) * 2.33])];
  const delik = KATI.filter(([, u, v]) => !zemin.engelMi(...dunya(u, v))); console.log('katı parça denetimi', KATI.length, '· açık', delik.length); for (const [ad, u, v] of delik) sorun.push(`içinden geçiliyor: ${ad} (${u.toFixed(1)}, ${v.toFixed(1)})`);
  // araba: çevreden içeri bakan her nokta kapalı mı
  let acik = 0; for (let u = 156.8; u < 265.5; u += 0.5) for (let v = -100.4; v < -56.6; v += 0.5) if (!zemin.yayaMi(...dunya(u, v))) acik++; if (acik) sorun.push(`arabaya açık ${acik} nokta`); console.log('merkez', BAZIT_PARK.x.toFixed(1), BAZIT_PARK.z.toFixed(1), 'içeride', parkta(BAZIT_PARK.x, BAZIT_PARK.z));
}
console.log(sorun.length ? 'SORUN:\n  ' + sorun.join('\n  ') : 'sorun yok'); process.exitCode = sorun.length ? 1 : 0;
