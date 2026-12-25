// Yolun tablasını düzler: yükselti verisi 30 m'lik; yamaca yan binen yolda araba yan yatıyordu (Taşlıçay'da Ağrı yolunda enine eğim %46, köy asfaltlarının üçte birinde %12'den çok).
// Yolun ve iki yanının ızgara düğümleri yolun orta kotuna oturur, sınıfına göre en çok %5–12 yan eğim kalır; düz yerde hiçbir şey değişmez.
//   Kasaba (yakin.bin): araclar/ilce/<ilçe>/duz.mjs içindeki "sonra" çağırır (araclar/ilce-duzle.mjs koşar).
//   Kır yolları (koyler.bin): node araclar/ilce-yolduz.mjs <ilçe>   Sıra: ilce-koy → (balikgolu-veri → balikgolu-arazi --uygula) → bu. Kaç kez koşulursa koşulsun ham karolardan başlar.
//     İlçe ayarında yolKaro: { tur: ['ana', 'ara'], kutu: [x0, z0, x1, z1] } varsa kutudaki bu yolların karosuz yerlerine de 20 m karo açılır (200 m'lik kaba ağda yol tablası düzlenemez).
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { pathToFileURL } from 'node:url';
const KOK = path.join(import.meta.dirname, '..'), VERI = (kod) => path.join(KOK, 'ornek/veri', kod), oku = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const IZIN = { ana: 0.05, ara: 0.06, sokak: 0.07, servis: 0.09, toprak: 0.11, 'ara/toprak': 0.08, 'toprak/stabilize': 0.08 }, yum = (t) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const uzak = (x, z, p) => { let e = 1e9; for (let i = 2; i < p.length; i += 2) { const ax = p[i - 2], az = p[i - 1], dx = p[i] - ax, dz = p[i + 1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); e = Math.min(e, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return e; };

// oyundaki son yol çizgileri (sehir.json + mahalle düzeltmeleri + cadde)
export async function kasabaYollari(kod) {
  await import('./ilce-uc.mjs'); const { mahalleVeriHazirla } = await import('../ornek/mahalle.js'), { caddeVeri } = await import('../ornek/ilce-cadde.js'), V = VERI(kod), S = oku(path.join(V, 'sehir.json')), c = path.join(V, 'cadde.json');
  mahalleVeriHazirla(S, {}, fs.readdirSync(path.join(V, 'mahalle')).filter((f) => f.endsWith('.json') && f !== 'liste.json').map((f) => oku(path.join(V, 'mahalle', f)))); if (fs.existsSync(c)) caddeVeri(S, oku(c)); return S;
}

// zemin: Float32Array (yerinde değişir; veri olmayan düğüm NaN), m: { x0, z0, dx, dz, nx, nz }, yollar: [{ p: [x, z, …], s, g, k? }], sular: [{ p, g }] (yatağı değişmez)
// pay: ızgarada yol kenarının üçgeni bu kadar dışarıdaki düğüme bağlı; solma: sonra bu uzunlukta araziye döner; dokunma(x, z): bu düğüm kalsın; enAz(x, z): bundan alçağa inmez
export function yolDuz(zemin, m, { yollar, sular = [], pay = 12, solma = 14, dokunma = () => false, enAz = null }) {
  const Y = (x, z) => { const u = (x - m.x0) / m.dx, v = (z - m.z0) / m.dz, i = Math.min(m.nx - 2, Math.max(0, Math.floor(u))), j = Math.min(m.nz - 2, Math.max(0, Math.floor(v))), a = Math.min(1, Math.max(0, u - i)), b = Math.min(1, Math.max(0, v - j)), k = j * m.nx + i, p = zemin; return a + b <= 1 ? p[k] + (p[k + 1] - p[k]) * a + (p[k + m.nx] - p[k]) * b : p[k + m.nx + 1] + (p[k + m.nx] - p[k + m.nx + 1]) * (1 - a) + (p[k + 1] - p[k + m.nx + 1]) * (1 - b); };
  const en = new Map();
  yollar.forEach((y, no) => {
    const izin = IZIN[y.s]; if (!izin || y.tunel || y.p.length < 4) return; const S = [], w = y.g / 2;
    for (let i = 2; i < y.p.length; i += 2) { const ax = y.p[i - 2], az = y.p[i - 1], dx = y.p[i] - ax, dz = y.p[i + 1] - az, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 3)); if (l < 0.1) continue; for (let k = i === 2 ? 0 : 1; k <= n; k++) S.push({ x: ax + (dx * k) / n, z: az + (dz * k) / n, nx: -dz / l, nz: dx / l }); }
    for (const q of S) { q.a = Y(q.x + q.nx * w, q.z + q.nz * w); q.b = Y(q.x - q.nx * w, q.z - q.nz * w); q.o = Y(q.x, q.z); q.e = (q.a - q.b) / y.g; q.var = Number.isFinite(q.a + q.b + q.o); }
    const ort = (al, R) => S.map((_, i) => { let t = 0, u = 0; for (let k = Math.max(0, i - R); k <= Math.min(S.length - 1, i + R); k++) { if (!S[k].var) continue; const g = 1 - Math.abs(k - i) / (R + 1); t += al(S[k]) * g; u += g; } return u ? t / u : NaN; });
    const C = ort((q) => Math.max(q.o, (q.a + q.b) / 2), 8), E = ort((q) => q.e, 5), F = ort((q) => yum((Math.abs(q.e) - izin) / 0.05), 5); // F: burada düzeltme gerekiyor mu (0..1)
    S.forEach((q, i) => { if (!q.var) return; const R = w + pay + solma, f = y.k ? 0 : Math.min(1, F[i] * 1.5), e = Math.max(-izin, Math.min(izin, E[i]));
      for (let j = Math.max(1, Math.ceil((q.z - R - m.z0) / m.dz)); j <= Math.min(m.nz - 2, Math.floor((q.z + R - m.z0) / m.dz)); j++) for (let a = Math.max(1, Math.ceil((q.x - R - m.x0) / m.dx)); a <= Math.min(m.nx - 2, Math.floor((q.x + R - m.x0) / m.dx)); a++) {
        const X = m.x0 + a * m.dx, Z = m.z0 + j * m.dz, d = Math.hypot(X - q.x, Z - q.z), k = j * m.nx + a; if (d > R || Number.isNaN(zemin[k])) continue; let L = en.get(k); if (!L) en.set(k, (L = new Map())); const once = L.get(no); if (once && once.d <= d) continue;
        L.set(no, { d, w, f, kot: C[i] + e * ((X - q.x) * q.nx + (Z - q.z) * q.nz) }); } });
  });
  const yeni = []; let n = 0, enCok = 0;
  for (const [k, L] of en) { const X = m.x0 + (k % m.nx) * m.dx, Z = m.z0 + Math.floor(k / m.nx) * m.dz; let g = 0, t = 0, W = 0;
    for (const { d, w, f, kot } of L.values()) { const s = yum(1 - (d - w - pay) / solma); if (!s) continue; const r = s / (0.5 + Math.max(0, d - w * 0.5)) ** 2; g += r; t += r * (zemin[k] + (kot - zemin[k]) * f); W = Math.max(W, s * f); } // düzgün yol (f = 0) kendi yerini tutar
    if (!W || !g || dokunma(X, Z)) continue; let q = yum(W * 2); if (sular.length) { const su = Math.min(...sular.map((d) => uzak(X, Z, d.p) - d.g / 2)); if (su < 5) q *= yum((su - 1) / 4); }
    let h = zemin[k] + (t / g - zemin[k]) * q; if (enAz) h = Math.max(h, Math.min(zemin[k], enAz(X, Z))); const f = Math.abs(h - zemin[k]); if (f < 0.01) continue; n++; enCok = Math.max(enCok, f); yeni.push([k, h]); }
  for (const [k, h] of yeni) zemin[k] = h; return { dugum: n, enCok: +enCok.toFixed(1) };
}

// Karosuz kalan yolların altına açılacak karolar: karo bölgesinin dış 200 m'si kaba araziye karıştığı için yolun 210 m yanı da karo ister. Kasaba kutusuna değen karo açılmaz (ilce-koy ile aynı).
async function yolKarolari(kod, J, { tur, kutu }) {
  const { ilceAc, demAc, ortuIzgara } = await import('./ilce-ortak.mjs'), { I, latlon } = await ilceAc(kod), K = J.karo, B = K.boy, N = K.n, U = I.uzak, Y = I.yakin, P = 210, Q = 150, var_ = new Set(K.liste.map((q) => q.join())), yeni = new Map();
  for (const y of J.yollar) if (tur.includes(y.tur) || tur.includes(y.tur + '/' + y.yuzey)) for (let i = 1; i < y.n.length; i++) { const [ax, az] = y.n[i - 1], [bx, bz] = y.n[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 50));
    for (let k = 0; k <= n; k++) { const X = ax + ((bx - ax) * k) / n, Z = az + ((bz - az) * k) / n; if (X < kutu[0] || Z < kutu[1] || X > kutu[2] || Z > kutu[3]) continue; for (const [p, q] of [[0, 0], [P, 0], [-P, 0], [0, P], [0, -P], [Q, Q], [-Q, Q], [Q, -Q], [-Q, -Q]]) { const a = Math.floor((X + p - K.x0) / B), c = Math.floor((Z + q - K.z0) / B), x = K.x0 + a * B, z = K.z0 + c * B, ad = a + ',' + c;
      if (var_.has(ad) || yeni.has(ad) || !(x + B <= Y.x0 || x >= Y.x1 || z + B <= Y.z0 || z >= Y.z1) || x < U.x0 + 400 || x + B > U.x1 - 400 || z < U.z0 + 400 || z + B > U.z1 - 400) continue; yeni.set(ad, [a, c]); } } }
  const liste = [...yeni.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]), H = new Uint16Array(liste.length * N * N), O = new Uint8Array(liste.length * N * N); if (!liste.length) return { liste, H, O };
  const [la1] = latlon(0, U.z0 - 300), [la0] = latlon(0, U.z1 + 300), [, lo0] = latlon(U.x0 - 300, 0), [, lo1] = latlon(U.x1 + 300, 0), yuk = await demAc(I.dem, [la0, la1, lo0, lo1]); let q = 0;
  for (const [t, [a, c]] of liste.entries()) { const x0 = K.x0 + a * B, z0 = K.z0 + c * B; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const h = yuk(...latlon(x0 + i * K.adim, z0 + j * K.adim)); if (!Number.isFinite(h)) throw new Error('yükselti yok ' + [x0, z0]); H[q++] = Math.max(0, Math.min(65535, Math.round((h - 1000) * 10))); } O.set(await ortuIzgara(I.ortu, { x0, z0, dx: K.adim, dz: K.adim, nx: N, nz: N }, latlon, true), t * N * N); }
  return { liste, H, O };
}

const GEN = (y) => y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.tur === 'sokak' ? 5 : y.yuzey === 'stabilize' ? 4.6 : 3.6); // koyler.js ile aynı
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const kod = process.argv[2], V = VERI(kod ?? '?'); if (!kod || !fs.existsSync(path.join(V, 'koyler.bin'))) { console.error('kullanım: node araclar/ilce-yolduz.mjs <ilçe>'); process.exit(1); }
  const O = path.join(KOK, 'ciktilar/onbellek', kod); fs.mkdirSync(O, { recursive: true }); const hamF = path.join(O, 'yolduz-oncesi-koyler.bin'), izF = path.join(O, 'yolduz-sonuc.txt'), F = path.join(V, 'koyler.bin'), ozet = (b) => createHash('sha1').update(b).digest('hex'), simdi = fs.readFileSync(F);
  const bizim = fs.existsSync(izF) && fs.existsSync(hamF) && fs.readFileSync(izF, 'utf8').trim() === ozet(simdi); if (!bizim) fs.writeFileSync(hamF, simdi); // karolar yeniden üretildiyse yeni ham hâl
  const ham = fs.readFileSync(hamF), J = oku(path.join(V, 'koyler.json')), K = J.karo, N = K.n, B = N - 1, meta = oku(path.join(V, 'meta.json')).yakin, OF = path.join(V, 'koyler-ortu.bin'), ortu = fs.readFileSync(OF), hamN = ham.length / 2 / N / N, once = K.liste.length; if (simdi.length !== once * N * N * 2 || ortu.length !== once * N * N || hamN > once) throw new Error('koyler.bin karo sayısıyla uyuşmuyor');
  K.liste = K.liste.slice(0, hamN); // sonrakiler geçen koşunun yol karoları
  const { default: ayar } = await import(`./ilce/${kod}.mjs`), ek = ayar.yolKaro ? await yolKarolari(kod, J, ayar.yolKaro) : { liste: [], H: [], O: [] }; K.liste.push(...ek.liste);
  const H = new Uint16Array(K.liste.length * N * N); H.set(new Uint16Array(ham.buffer.slice(ham.byteOffset, ham.byteOffset + ham.length))); H.set(ek.H, hamN * N * N);
  const a0 = Math.min(...K.liste.map((q) => q[0])), a1 = Math.max(...K.liste.map((q) => q[0])), c0 = Math.min(...K.liste.map((q) => q[1])), c1 = Math.max(...K.liste.map((q) => q[1])), m = { x0: K.x0 + a0 * K.boy, z0: K.z0 + c0 * K.boy, dx: K.adim, dz: K.adim, nx: (a1 - a0 + 1) * B + 1, nz: (c1 - c0 + 1) * B + 1 }, G = new Float32Array(m.nx * m.nz).fill(NaN);
  const yer = ([a, c], i, j) => ((c - c0) * B + j) * m.nx + (a - a0) * B + i; let dikis = 0; const dikisYer = []; K.liste.forEach((q, t) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = yer(q, i, j), h = 1000 + H[t * N * N + j * N + i] / 10; if (t >= hamN && G[k] === G[k]) { const f = Math.abs(G[k] - h); if (f > 0.5) dikisYer.push([m.x0 + (k % m.nx) * m.dx, m.z0 + Math.floor(k / m.nx) * m.dz, +(G[k] - h).toFixed(1)]); dikis = Math.max(dikis, f); } else G[k] = h; } }); // ortak kenarda eski karonun (göl yatağı) kotu kalır
  if (dikisYer.length) console.log('yeni karonun kenarı eskisinden 0,5 m\'den çok ayrı:', dikisYer.length, 'düğüm, en çok', dikis.toFixed(1), JSON.stringify(dikisYer.slice(0, 6)));
  const yollar = J.yollar.filter((y) => y.n?.length > 1).map((y) => ({ p: y.n.flat(), g: GEN(y), s: IZIN[`${y.tur}/${y.yuzey}`] ? `${y.tur}/${y.yuzey}` : y.tur })), mx1 = meta.x0 + (meta.nx - 1) * meta.dx, mz1 = meta.z0 + (meta.nz - 1) * meta.dz, gf = path.join(V, 'balikgolu.json');
  let gol = null; if (fs.existsSync(gf)) { const g = oku(gf), k = [...g.kiyi, g.kiyi[0], g.kiyi[1]], ic = (x, z) => { let c = false; const p = g.kiyi; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < ((p[j] - p[i]) * (z - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < k.length; i += 2) { x0 = Math.min(x0, k[i]); x1 = Math.max(x1, k[i]); z0 = Math.min(z0, k[i + 1]); z1 = Math.max(z1, k[i + 1]); } gol = { su: g.su, yakin: (x, z) => x > x0 - 60 && x < x1 + 60 && z > z0 - 60 && z < z1 + 60, uz: (x, z) => (ic(x, z) ? -1 : uzak(x, z, k)) }; }
  const dokunma = (x, z) => (x > meta.x0 && x < mx1 && z > meta.z0 && z < mz1) || (!!gol && gol.yakin(x, z) && gol.uz(x, z) < 6), enAz = gol ? (x, z) => (gol.yakin(x, z) && gol.uz(x, z) < 60 ? gol.su + 1.3 : -1e9) : null; // göl yatağı ve kıyı çizgisi kalır; kıyı yolu suya inmez
  const R = []; for (let t = 0; t < 2; t++) R.push(yolDuz(G, m, { yollar, pay: 15, solma: 20, dokunma, enAz })); let deg = 0; K.liste.forEach((q, t) => { for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = t * N * N + j * N + i, v = Math.round((G[yer(q, i, j)] - 1000) * 10); if (Math.abs(v - H[k]) >= 1) { H[k] = v; deg++; } } });
  const b = Buffer.from(H.buffer); if (ek.liste.length || once !== hamN) { fs.writeFileSync(OF, Buffer.concat([ortu.subarray(0, hamN * N * N), Buffer.from(ek.O)])); fs.writeFileSync(path.join(V, 'koyler.json'), JSON.stringify(J)); }
  fs.writeFileSync(F, b); fs.writeFileSync(izF, ozet(b)); console.log(kod, bizim ? 'ham kopyadan' : 'yeni karolardan', `karo ${hamN} + yol için ${ek.liste.length}`, JSON.stringify(R), 'değişen hücre', deg, '/', H.length);
}
