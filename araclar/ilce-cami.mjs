// Camileri mahalle çizimine işler: araclar/ilce/<ilçe>/camiler.mjs listesinden komut/<parça>-cami.txt dosyalarını yazar (sonra: ilce-kipi … mahalle-duzelt).
//   node araclar/ilce-cami.mjs <ilçe> [ad,ad]   (ad verilirse yalnız o camiler; dosya: <parça>-cami.txt)
// Oyun, mahalle çizimindeki binaya dokunmaz; OSM'de cami olan yer parçada ev olarak çizildiyse minaresiz kalır. Listeyi yazmadan önce `python araclar/ilce-cami.py <ilçe> <resim>`
// ile uydu karelerine bak (kırmızı: OSM tabanı, yeşil: çizilen dam).
// tip 'kaide': bina duruyor, yalnız minaresi eklenir. tip 'cami': düz dam + kubbe + minare (bina.js). tip 'cati': kubbesiz, kiremit/sac çatılı mahalle camisi; bina.js çatılı binaya minare koymadığından duvarın içine
// saklanan küçük bir "kaide" (3,6 m'lik cami) minareyi köşede dışarı çıkarır. Minare köşesi yola ve komşu binaya göre kendiliğinden seçilir (köşe sırası çevrilerek). Yeri biliniyorsa minareYer: [x, z] (en yakın köşe).
import fs from 'node:fs'; import path from 'node:path';
const ilce = process.argv[2], KOK = path.join(import.meta.dirname, '..'), M = path.join(KOK, 'ciktilar/mahalle', ilce ?? '-'), oku = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const CAMILER = (await import(`./ilce/${ilce}/camiler.mjs`)).CAMILER.filter((c) => !process.argv[3] || process.argv[3].split(',').includes(c.ad)), Y = oku(path.join(KOK, `ornek/veri/${ilce}/yerler.json`)).filter((y) => y.tur === 'hizmet:place_of_worship' && y.halka);
const { tabanOlcu } = await import('../ornek/bina.js');
const r1 = (v) => Math.round(v * 10) / 10, ic = (p, x, z) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const uzak = (p, x, z, kapali) => { let e = 1e9; for (let i = 0; i + (kapali ? 0 : 2) < p.length; i += 2) { const j = (i + 2) % p.length, a = p[i], b = p[i + 1], dx = p[j] - a, dz = p[j + 1] - b, t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(a + t * dx - x, b + t * dz - z)); } return e; };
const minareler = (p, m) => { const O = tabanOlcu(p), r = O.aci * Math.PI / 180, ux = Math.cos(r), uz = Math.sin(r), vx = -uz, vz = ux; return [[1, -1], [-1, 1], [1, 1], [-1, -1]].slice(0, m).map(([a, b]) => [O.cx + ux * a * (O.boy / 2 + 1.4) + vx * b * (O.en / 2 + 1.4), O.cz + uz * a * (O.boy / 2 + 1.4) + vz * b * (O.en / 2 + 1.4)]); };
const sirala = (p) => { const n = p.length / 2, P = Array.from({ length: n }, (_, i) => [p[i * 2], p[i * 2 + 1]]), c = []; for (const q of [P, [...P].reverse()]) for (let k = 0; k < n; k++) c.push([...q.slice(k), ...q.slice(0, k)].flat()); return c; };
const EG = oku(path.join(KOK, `ornek/veri/${ilce}/mahalle/${CAMILER[0].parca}.json`)).egiklik, kayma = (h) => [EG.k * h * Math.sin(EG.aci * Math.PI / 180), -EG.k * h * Math.cos(EG.aci * Math.PI / 180)];
const cikti = new Map();
for (const C of CAMILER) {
  const T = oku(path.join(M, C.parca, 'taban.json')), yol = oku(path.join(M, C.parca, 'yol-son.json')).yollar, sil = new Set(C.sil ?? []), S = [];
  const kalkan = (b) => sil.has(b.no) || (C.esil ?? []).some(([x, z]) => ic(b.dam ?? b.p, x, z));
  for (const e of C.esil ?? []) if (!T.some((b) => b.no >= 2000 && ic(b.dam ?? b.p, ...e))) console.log(`UYARI ${C.ad}: esil ${e} altında elle çizilmiş bina yok`);
  for (const n of sil) if (!T.some((b) => b.no === n)) console.log(`UYARI ${C.ad}: ${n} yok`);
  const [ex, ez] = kayma(3), komsu = [...T.filter((b) => !kalkan(b)).map((b) => b.p), ...(C.ekle ?? []).map((e) => e.split('|')[0].trim().split(' ').slice(2).flatMap((q) => q.split(',').map((v, i) => +v + (i ? ez : ex))))], yuk = C.yuk ?? 6, [kx, kz] = kayma(yuk);
  let taban; if (C.dam) taban = C.dam.flatMap(([x, z]) => [r1(x + kx), r1(z + kz)]); else { const y = Y.find((q) => ic(q.halka, C.x, C.z) || Math.hypot(q.x - C.x, q.z - C.z) < 3); if (!y) { console.log('UYARI: OSM halkası yok', C.ad); continue; } const b = C.buyut ?? 1; taban = y.halka.map((v, i) => r1(i % 2 ? y.z + (v - y.z) * b : y.x + (v - y.x) * b)); }
  const acik = (x, z) => { let e = 9; for (const q of yol) e = Math.min(e, uzak(q.p, x, z) - (q.g ?? 6) / 2 - 1.2); for (const p of komsu) e = Math.min(e, ic(p, x, z) ? -5 : uzak(p, x, z, true) - 1.2); return e; };
  if (C.sil?.length) S.push('sil ' + C.sil.join(' ')); if (C.esil?.length) S.push('kare 0 0 1', ...C.esil.map((e) => 'esil ' + e.join(','))); else S.push('kare 0 0 1');
  const nokta = (p) => { const q = []; for (let i = 0; i < p.length; i += 2) q.push(p[i] + ',' + p[i + 1]); return q.join(' '); }, cephe = C.cephe ?? '#e4ded0', kr = C.kubbeRenk ?? '#8a9397', m = C.minare ?? 1, mY = C.minareYuk ?? 24;
  const sec = (aday, n) => { let en = null; for (const p of aday) { const Q = minareler(p, n), a = Math.min(3, ...Q.map((q) => acik(...q))), puan = C.minareYer ? -Math.hypot(Q[0][0] - C.minareYer[0], Q[0][1] - C.minareYer[1]) : a - Q[0][1] * 0.02; if (!en || puan > en.puan) en = { p, puan, a, Q }; } return en; }; // eşitlikte kuzey köşesi (kıble güneyde)
  let s; if (C.tip === 'cami') { s = sec(sirala(taban), Math.max(1, m)); S.push(`e 1 d ${nokta(s.p)} | ${C.renk} | ${JSON.stringify({ tur: 'cami', katYuk: yuk, kubbe: C.kubbe, kubbeRenk: kr, minare: m, minareYuk: mY, cephe, dukkan: false, zeminde: 1, ...C.ek })}`); }
  else { if (C.tip !== 'kaide') S.push(`e 1 k ${nokta(taban)} | ${C.renk} | ${JSON.stringify({ tur: 'resmi', katYuk: yuk, cephe, pEn: 1.1, pBoy: 2.4, pAlt: 1.3, pAralik: 3.2, dukkan: false, balkon: false, silme: true, zeminde: 1, ...C.ek })}`);
    const O = tabanOlcu(taban), r = O.aci * Math.PI / 180, u = [Math.cos(r), Math.sin(r)], v = [-u[1], u[0]], aday = [];
    for (const a of [-1, 1]) for (const b of [-1, 1]) { const A = a * (O.boy / 2 - 1.95), B = b * (O.en / 2 - 1.95), cx = O.cx + u[0] * A + v[0] * B, cz = O.cz + u[1] * A + v[1] * B, hx = O.cx + u[0] * a * (O.boy / 2 + 1.25) + v[0] * b * (O.en / 2 + 1.25), hz = O.cz + u[1] * a * (O.boy / 2 + 1.25) + v[1] * b * (O.en / 2 + 1.25);
      let en = null; for (const [P, Q] of [[1.8, 1.8], [1.95, 1.75], [1.75, 1.95], [1.9, 1.8], [1.8, 1.9]]) { const kare = [[-P, -Q], [P, -Q], [P, Q], [-P, Q]].flatMap(([p, q]) => [r1(cx + u[0] * p + v[0] * q), r1(cz + u[1] * p + v[1] * q)]);
        for (const p of sirala(kare)) { const [q] = minareler(p, 1); const h = Math.hypot(q[0] - hx, q[1] - hz); if (!en || h < en.h) en = { h, p }; } }
      if (en.h < 1) aday.push(en.p); }
    s = sec(aday, 1); if (s && m) S.push(`e 1 d ${nokta(s.p)} | #8f8a84 | ${JSON.stringify({ tur: 'cami', katYuk: 2, kubbe: 2, kubbeRenk: kr, minare: 1, minareYuk: mY, cephe, dukkan: false, pencere: false, zeminde: 1 })}`); }
  for (const e of C.ekle ?? []) S.push('e ' + e);
  console.log(`${C.ad.padEnd(24)} ${C.parca.padEnd(16)} minare ${m ? s.Q.map((q) => q.map(r1).join(',')).join(' ') + ` açıklık ${s.a.toFixed(1)}` : 'yok'}`);
  if (m && s.a < 0.3) console.log('  UYARI: minare yola ya da komşu binaya değiyor');
  if (!cikti.has(C.parca)) cikti.set(C.parca, []); cikti.get(C.parca).push('// ' + C.ad, ...S);
}
for (const [a, s] of cikti) fs.writeFileSync(path.join(KOK, `araclar/ilce/${ilce}/komut/${a}-cami${process.argv[3] ? '-ek' : ''}.txt`), s.join('\n') + '\n');
console.log([...cikti.keys()].join(' '));
