// Köyün ince zemini: 20 m'lik yükselti ızgarasının tutamadığı dere yatakları ve yarlar (Esnemez denemesi, 2026-12-27).
// Çizgiler uydudan elle okundu (Esri World Imagery 2025-06-19, 20 m ızgaralı kareler), yatak kotu Copernicus GLO-30'dan hesaplanır:
// arazi − derinlik, akış yönünde hep alçalır. DERİNLİK VE YAR BOYU TAHMİNDİR (gölge boyu ve köy videolarındaki yarlar); ölçülmüş veri yok.
// Kullanım: node araclar/koy-zemin-yaz.mjs   → ornek/veri/koy/zemin.json (elle değiştirilmez); ekrana kot, derinlik ve değdiği evler.
import fs from 'node:fs';
import path from 'node:path';

const KOK = path.join(import.meta.dirname, '..'), oku = (f) => JSON.parse(fs.readFileSync(path.join(KOK, 'ornek/veri', f), 'utf8'));
const V = oku('koyler.json'), K = V.karo, bin = fs.readFileSync(path.join(KOK, 'ornek/veri/koyler.bin')), H16 = new Uint16Array(bin.buffer, bin.byteOffset, bin.length / 2);
const sira = new Map(K.liste.map(([a, b], i) => [a + ',' + b, i])), NN = K.n * K.n;
const yer = (x, z) => { const a = Math.floor((x - K.x0) / K.boy), b = Math.floor((z - K.z0) / K.boy), i = sira.get(a + ',' + b); if (i === undefined) return NaN;
  const fx = (x - K.x0 - a * K.boy) / K.adim, fz = (z - K.z0 - b * K.boy) / K.adim, c = Math.min(K.n - 2, Math.floor(fx)), r = Math.min(K.n - 2, Math.floor(fz)), s = fx - c, t = fz - r, h = (m, n) => 1000 + H16[i * NN + n * K.n + m] / 10;
  return s + t <= 1 ? h(c, r) + (h(c + 1, r) - h(c, r)) * s + (h(c, r + 1) - h(c, r)) * t : h(c + 1, r + 1) + (h(c, r + 1) - h(c + 1, r + 1)) * (1 - s) + (h(c + 1, r) - h(c + 1, r + 1)) * (1 - t); };

// KAYDIR: Esri karesi oyundaki evlerin (Bing'e oturan tabanlar) ~4–5 m doğusunda, haritadaki yollarla aynı yerde: ortası alınır
const KOYLER = [{ ad: 'Esnemez', id: 'k2292610116', kaydir: [-3, -1],
  // yatak: [x, z, derinlik, tabanın yarı eni, yamacın yatay eni], akış yönünde
  dereler: [
    { ad: null, gen: 1.5, n: [[-19600, 6352, 0.3, 2, 5], [-19560, 6345, 1, 2.4, 6], [-19530, 6338, 1.3, 2.4, 6], [-19500, 6333, 1.6, 2.4, 5], [-19478, 6331, 2, 2.4, 5], [-19455, 6340, 2.3, 2.4, 4.5], [-19438, 6352, 2.5, 2.4, 4.5], [-19415, 6361, 2.6, 2.4, 4.5], [-19390, 6363, 2.6, 2.4, 4.5], [-19370, 6357, 2.6, 2.4, 4], [-19355, 6346, 2.6, 2.4, 4],
      [-19338, 6338, 2.8, 2.4, 4], [-19315, 6338, 3, 2.4, 4], [-19290, 6337, 3, 2.4, 4], [-19272, 6331, 3, 2.4, 4], [-19258, 6319, 3.1, 2.4, 4], [-19250, 6305, 3.2, 2.4, 4], [-19246, 6294, 3.2, 2.4, 4], [-19232, 6289, 3.2, 2.4, 4], [-19210, 6288, 3.2, 2.4, 4], [-19198, 6280, 3.2, 2.4, 4], [-19191, 6266, 3.2, 2.4, 4], [-19188, 6250, 3, 2.4, 4],
      [-19189, 6236, 2.8, 2.4, 4], [-19192, 6221, 2.6, 2.4, 4], [-19186, 6204, 2.6, 2.4, 4], [-19175, 6190, 2.6, 2.4, 3.6], [-19170, 6172, 2.6, 2.2, 3.2], [-19170, 6150, 2.5, 2.2, 3.2], [-19175.5, 6130, 2.4, 2.2, 3.2], [-19177, 6110, 2.3, 2.2, 3.2], [-19174, 6090, 2.3, 2.2, 3.2], [-19168, 6073, 2.2, 2.2, 3.2], [-19160, 6058, 2.2, 2.2, 3.2], [-19153, 6044, 2.2, 2.2, 3.2],
      [-19160, 6028, 2.2, 2.2, 3.2], [-19161, 6010, 2.2, 2.2, 3.2], [-19158, 5994, 2.1, 2.2, 3.2], [-19147, 5978, 2.1, 2.2, 3.2], [-19141, 5960, 2.1, 2.2, 3.2], [-19144, 5940, 2, 2.2, 3.4], [-19147, 5915, 2, 2.2, 3.4], [-19150, 5890, 2, 2.2, 3.4], [-19153, 5867, 2, 2.2, 3.4], [-19157, 5838, 2, 2.2, 3.4], [-19163, 5810, 1.9, 2.2, 3.4], [-19170, 5788, 1.9, 2.2, 3.4],
      [-19179, 5763, 1.8, 2.2, 3.4], [-19178, 5740, 1.8, 2.2, 3.4], [-19169, 5724, 1.8, 2.2, 3.4], [-19170, 5710, 1.7, 2.2, 3.4], [-19176, 5695, 1.7, 2.2, 3.4], [-19175, 5681, 1.6, 2.2, 3.4], [-19172, 5654, 1.4, 2.2, 3.4], [-19168, 5620, 1.1, 2.2, 4], [-19165, 5585, 0.3, 2, 4]] },
    { ad: null, gen: 1.1, n: [[-19700, 6112, 0.3, 2, 4], [-19668, 6098, 1, 2, 4], [-19645, 6078, 1.3, 2, 4], [-19628, 6052, 1.4, 2, 4], [-19615, 6025, 1.4, 2, 4], [-19606, 6002, 1.4, 2, 4], [-19585, 5985, 1.4, 2, 4], [-19566, 5965, 1.4, 2, 4], [-19548, 5940, 1.4, 2, 4], [-19532, 5912, 1.4, 2, 4], [-19519, 5885, 1.4, 2, 4], [-19511, 5860, 1.4, 2, 4], [-19508, 5835, 1.4, 2, 4], [-19507, 5808, 1.4, 2, 4], [-19505, 5785, 1.3, 2, 4], [-19492, 5755, 1.2, 2, 4], [-19470, 5725, 1.1, 2, 4], [-19448, 5690, 0.3, 2, 4]] },
  ],
  // yar: çizgi boyunca h metrelik basamak; r: basamağın araziye karıştığı uzaklık; alcak: çizgi yönünde giderken alçak yan
  yarlar: [
    { ad: 'bazalt yarık, doğu yüzü', h: 7.5, r: 26, alcak: 'sag', kaya: 1, n: [[-19058, 6335], [-19066, 6339], [-19073, 6344], [-19079, 6352], [-19083, 6360], [-19078, 6370], [-19071, 6380], [-19067, 6392], [-19065, 6404], [-19067, 6413], [-19072, 6421]] },
    { ad: 'bazalt yarık, üst basamak', h: 4.5, r: 13, alcak: 'sag', kaya: 1, n: [[-19050, 6370], [-19055, 6380], [-19053, 6392], [-19049, 6408], [-19046, 6424], [-19045, 6438], [-19040, 6450], [-19033, 6459]] },
    { ad: 'bazalt yarık, batı yüzü', h: 3, r: 17, alcak: 'sol', kaya: 1, n: [[-19127, 6326], [-19124, 6345], [-19118, 6362], [-19108, 6376], [-19097, 6388], [-19090, 6398], [-19084, 6411]] },
    { ad: 'tepenin kuzeybatı dudağı', h: 3.5, r: 16, alcak: 'sol', kaya: 1, n: [[-19526, 6053], [-19510, 6044], [-19490, 6036], [-19470, 6028], [-19448, 6019], [-19428, 6010], [-19410, 5996], [-19396, 5979], [-19388, 5964]] },
    { ad: 'tepenin batı yarığı', h: 4, r: 14, alcak: 'sag', kaya: 1, n: [[-19521, 6050], [-19516, 6070], [-19513, 6090], [-19510, 6107]] },
    { ad: 'kuzeybatıdaki dik yüz', h: 8, r: 24, alcak: 'sol', kaya: 0, n: [[-19693, 5890], [-19689, 5862], [-19677, 5842], [-19660, 5826], [-19645, 5812], [-19625, 5798]] },
    // Esri'deki kırık kenarlar. Alçak tarafı GLO-30 kesitiyle karşılaştır, kademelerin boyu tahmin.
    { ad: 'kuzeybatı, alt kaya eşiği', h: 3.2, r: 16, alcak: 'sag', kaya: 1, n: [[-19708, 5968], [-19691, 5941], [-19670, 5919], [-19644, 5909], [-19626, 5879], [-19605, 5868], [-19579, 5860], [-19548, 5842]] },
    { ad: 'batı yolunun altındaki kırık', h: 3, r: 17, alcak: 'sol', kaya: 1, n: [[-19510, 6245], [-19494, 6251], [-19479, 6277], [-19464, 6291], [-19459, 6315], [-19439, 6341], [-19424, 6349]] },
    { ad: 'doğu yamacının alt basamağı', h: 2.5, r: 15, alcak: 'sag', kaya: 1, n: [[-18833, 6106], [-18839, 6129], [-18847, 6142], [-18848, 6160], [-18865, 6185], [-18850, 6212], [-18854, 6240], [-18850, 6261], [-18846, 6285], [-18845, 6302]] },
  ] }];

const yum = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, yuv = (v, k = 10) => Math.round(v * k) / k;
const sikla = (N, adim) => { const r = []; for (let i = 0; i < N.length - 1; i++) { const p = [N[Math.max(0, i - 1)], N[i], N[i + 1], N[Math.min(N.length - 1, i + 2)]], m = Math.max(1, Math.round(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / adim));
  for (let k = 0; k < m; k++) { const t = k / m; r.push(p[1].map((_, q) => q < 2 ? 0.5 * (2 * p[1][q] + (p[2][q] - p[0][q]) * t + (2 * p[0][q] - 5 * p[1][q] + 4 * p[2][q] - p[3][q]) * t * t + (3 * p[1][q] - p[0][q] - 3 * p[2][q] + p[3][q]) * t ** 3) : p[1][q] + (p[2][q] - p[1][q]) * t)); } } r.push(N.at(-1)); return r; };
const uzak = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
const cikti = {};
for (const k of KOYLER) {
  const evler = oku('koy/' + k.ad.toLocaleLowerCase('tr-TR') + '.json').binalar, kay = (n) => n.map(([x, z, ...q]) => [x + k.kaydir[0], z + k.kaydir[1], ...q]);
  const dereler = k.dereler.map((d, no) => {
    const N = sikla(kay(d.n), 4), ham = N.map(([x, z]) => { let t = 0; for (const [a, b] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]]) t += yer(x + a, z + b) / 5; return t; });
    const duz = ham.map((_, i) => { let t = 0, w = 0; for (let j = -4; j <= 4; j++) if (ham[i + j] !== undefined) { const u = 5 - Math.abs(j); t += ham[i + j] * u; w += u; } return t / w; });
    const kot = duz.map((y, i) => y - N[i][2]); for (let i = 1; i < kot.length; i++) kot[i] = Math.min(kot[i], kot[i - 1] - 0.012); // hep aşağı
    const der = N.map(([x, z], i) => ham[i] - kot[i]), en = Math.max(...der), yerEn = der.indexOf(en); let boy = 0; for (let i = 1; i < N.length; i++) boy += Math.hypot(N[i][0] - N[i - 1][0], N[i][1] - N[i - 1][1]);
    console.log(`${k.ad} dere ${no}: ${Math.round(boy)} m, kot ${yuv(kot[0])} → ${yuv(kot.at(-1))}, en derin ${yuv(en)} m (${N[yerEn].slice(0, 2).map(Math.round)})`);
    console.log('  derinlik (40 m\'de bir): ' + der.filter((_, i) => i % 10 === 0).map((v) => yuv(v)).join(' '));
    evler.forEach((b, i) => { const m = b.p.reduce((s, q) => [s[0] + q[0] / b.p.length, s[1] + q[1] / b.p.length], [0, 0]); let e = 1e9; for (const [x, z] of [...b.p, m]) for (let j = 1; j < N.length; j++) e = Math.min(e, uzak(x, z, N[j - 1], N[j])); if (e < 4) console.log(`  yatağa ${yuv(e)} m: bina ${i} (${m.map(Math.round)})`); });
    return { tur: 'stream', ince: true, gen: d.gen, n: N.map(([x, z]) => [yuv(x), yuv(z)]), k: N.map(([, , , t, y], i) => [yuv(kot[i], 100), yuv(t), yuv(y)]) };
  });
  const yarlar = k.yarlar.map(({ ad, h, r, alcak, kaya, n }) => { const N = sikla(kay(n), 4); evler.forEach((b, i) => { let e = 1e9; for (const [x, z] of b.p) for (let j = 1; j < N.length; j++) e = Math.min(e, uzak(x, z, N[j - 1], N[j])); if (e < 4) console.log(`  ${ad}: ${yuv(e)} m, bina ${i}`); }); return { ad, h, r, y: alcak === 'sag' ? 1 : -1, kaya, n: N.map(([x, z]) => [yuv(x), yuv(z)]) }; });
  cikti[k.id] = { ad: k.ad, kaynak: 'Çizgiler Esri World Imagery (2025-06-19) üstünden okundu; yatak kotu Copernicus GLO-30 − tahminî derinlik; yar boyu tahmin.', dereler, yarlar };
}
const yol = path.join(KOK, 'ornek/veri/koy/zemin.json'); fs.writeFileSync(yol, JSON.stringify(cikti)); console.log('yazıldı', yol, (fs.statSync(yol).size / 1024).toFixed(1) + ' KB');
