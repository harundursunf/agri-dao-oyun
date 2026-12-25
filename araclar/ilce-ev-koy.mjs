// İlçe köylerinin evleri: köyün yapılarını tarayıcısız kurar, duvar/çatı/ayrıntı dağılımını Esnemez'le yan yana yazar, üçgeni
// eski sürümle kıyaslar, geçersiz sayı ve yola taşan parça sayar. İstenirse işlemcide kaba bir görüntü çizer.
//   node araclar/ilce-ev-koy.mjs                      yedi ilçeden ikişer köy + Esnemez + Dostali (tablo)
//   node araclar/ilce-ev-koy.mjs hamur Karadoğu       tek köy
//   … --mobil                telefon kurulumu
//   … --ciz oto              ciktilar/ilce-ev-koy/<köy>-<genel|yol|yan>-<once|sonra>.png   (ya da ad:x,y,z>hx,hy,hz; y ve hy yerden)
//   ESKI=<commit>            kıyas sürümü (öntanım 0acf031: bu iş başlamadan önceki hâl); ESKI=- kıyassız
import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os'; import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
globalThis.document ??= { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => vekil(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }), addEventListener() {} };
console.warn = () => {}; console.info = () => {};
const KOK = path.join(import.meta.dirname, '..'), ORNEK = path.join(KOK, 'ornek'), arg = process.argv.slice(2);
const deger = (b) => (arg.includes(b) ? arg[arg.indexOf(b) + 1] : null), MOBIL = arg.includes('--mobil'), CIZ = deger('--ciz'), ESKI = process.env.ESKI ?? '0acf031';
const [ILCE, KOY] = arg.filter((a, i) => !a.startsWith('--') && arg[i - 1] !== '--ciz');
const LISTE = ILCE ? [[ILCE, KOY]] : [['dogubayazit', 'Esnemez'], ['dogubayazit', 'Dostali'], ['merkez', 'Aşkale'], ['merkez', 'Yolugüzel'], ['taslicay', 'Geçitveren'], ['taslicay', 'Dilekyazı'], ['diyadin', 'Davutköy'], ['diyadin', 'Yeşildurak'],
  ['eleskirt', 'Yücekapı'], ['eleskirt', 'Sarıköy'], ['hamur', 'Karadoğu'], ['hamur', 'Kılıç'], ['tutak', 'Oğlaksuyu'], ['tutak', 'Taşbudak'], ['patnos', 'Yukarı Göçmez'], ['patnos', 'Uzungün']];
const T = await import(pathToFileURL(path.join(ORNEK, 'lib/three.module.js')).href);
const yeniMod = await import(pathToFileURL(path.join(ORNEK, 'koy-yapilari.js')).href);
let eskiMod = null;
if (ESKI !== '-') { // eski sürüm: iki dosya geçici klasöre yazılır, öbür içe aktarmalar depodaki dosyalara bağlanır
  const D = fs.mkdtempSync(path.join(os.tmpdir(), 'koy-eski-'));
  for (const f of ['koy-cephe.js', 'koy-yapilari.js']) fs.writeFileSync(path.join(D, f), execFileSync('git', ['show', `${ESKI}:ornek/${f}`], { cwd: KOK, encoding: 'utf8', maxBuffer: 1 << 26 }).replace(/from '\.\/(.+?)'/g, (m, y) => (y === 'koy-cephe.js' ? m : `from '${pathToFileURL(path.join(ORNEK, y)).href}'`)));
  fs.writeFileSync(path.join(D, 'package.json'), '{"type":"module"}');
  eskiMod = await import(pathToFileURL(path.join(D, 'koy-yapilari.js')).href); process.on('exit', () => fs.rmSync(D, { recursive: true, force: true }));
}
const json = (f) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
let _v = null;
function veriAl(ilce) { // koyler.js'in yüklediği gibi: ayrıntı dosyaları, köy yolları (enleriyle), karo yükseltisi
  if (_v?.ilce === ilce) return _v;
  const V = path.join(ORNEK, 'veri', ilce === 'dogubayazit' ? '' : ilce), v = json(path.join(V, 'koyler.json')); if (!v) throw new Error('ilçe yok: ' + ilce);
  for (const ad of json(path.join(V, 'koy/dizin.json')) ?? []) {
    const a = json(path.join(V, 'koy', ad + '.json')), k = a && v.koyler.find((q) => q.id === a.id); if (!k) continue;
    if (a.ekBinalar) { k.binalar.push(...a.ekBinalar); continue; }
    k.binalar = a.binalar; k.ayrinti = a; k.duvar = [...(k.duvar ?? []), ...(a.duvarlar ?? [])]; for (const q of ['cesme', 'cami', 'okul']) if (a[q]?.length) k[q] = a[q];
    if (a.osmYolSil) v.yollar = v.yollar.filter((y) => !a.osmYolSil.some(([x, z]) => Math.abs(y.n[0][0] - x) < 0.05 && Math.abs(y.n[0][1] - z) < 0.05)); v.yollar.push(...(a.yollar ?? []));
  }
  const K = v.karo, b = fs.readFileSync(path.join(V, 'koyler.bin')), H16 = new Uint16Array(b.buffer, b.byteOffset, b.length >> 1), NN = K.n * K.n, yer = new Map(K.liste.map(([a, c], i) => [a * 4096 + c, i]));
  const y = (x, z) => { const fx = (x - K.x0) / K.boy, fz = (z - K.z0) / K.boy, ti = Math.floor(fx), tj = Math.floor(fz), k = yer.get(ti * 4096 + tj); if (k === undefined) return 1500; const u = (fx - ti) * (K.n - 1), w = (fz - tj) * (K.n - 1), i = Math.min(K.n - 2, Math.floor(u)), j = Math.min(K.n - 2, Math.floor(w)), h = (a, c) => 1000 + H16[k * NN + c * K.n + a] / 10, s = u - i, t = w - j; return (h(i, j) * (1 - s) + h(i + 1, j) * s) * (1 - t) + (h(i, j + 1) * (1 - s) + h(i + 1, j + 1) * s) * t; };
  return (_v = { ilce, v, y });
}
function yolKur(yollar) {
  const kova = new Map(), h = (x) => Math.floor(x / 40);
  for (const q of yollar) { const r = (q.gen ?? (q.tur === 'ana' ? 9 : q.tur === 'ara' ? 6.6 : q.tur === 'sokak' ? 5 : q.yuzey === 'stabilize' ? 4.6 : 3.6)) / 2;
    for (let i = 1; i < q.n.length; i++) { const [x, z] = q.n[i - 1], [u, w] = q.n[i], p = { x, z, dx: u - x, dz: w - z, r }; p.l = p.dx * p.dx + p.dz * p.dz || 1; for (let a = h(Math.min(x, u) - r - 1); a <= h(Math.max(x, u) + r + 1); a++) for (let c = h(Math.min(z, w) - r - 1); c <= h(Math.max(z, w) + r + 1); c++) { const n = a * 65536 + c; let L = kova.get(n); if (!L) kova.set(n, (L = [])); L.push(p); } } }
  return (x, z, pay = 0.8) => (kova.get(h(x) * 65536 + h(z)) ?? []).some((s) => { const t = Math.max(0, Math.min(1, ((x - s.x) * s.dx + (z - s.z) * s.dz) / s.l)); return Math.hypot(x - s.x - t * s.dx, z - s.z - t * s.dz) < s.r + pay; });
}
const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > z) !== (p[j][1] > z) && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) ic = !ic; return ic; };
const kenaraUzak = (x, z, p) => { let en = 1e9; for (let i = 0; i < p.length; i++) { const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); en = Math.min(en, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return en; };
function girdiKur(ilce, ad) {
  const { v, y } = veriAl(ilce), dz = (q) => (q ?? '').toLocaleLowerCase('tr-TR'), k = v.koyler.find((q) => dz(q.ad) === dz(ad) || q.id === ad); if (!k) throw new Error('köy yok: ' + ad);
  const Y = v.yollar.filter((q) => q.n.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < 900)), yolda = yolKur(Y), kova = new Map();
  for (const b of k.binalar) { const X = b.p.map((q) => q[0]), Z = b.p.map((q) => q[1]); for (let a = Math.floor(Math.min(...X) / 16); a <= Math.floor(Math.max(...X) / 16); a++) for (let c = Math.floor(Math.min(...Z) / 16); c <= Math.floor(Math.max(...Z) / 16); c++) { const n = a * 65536 + c; if (!kova.has(n)) kova.set(n, []); kova.get(n).push(b.p); } }
  const kap = (x, z) => kova.get(Math.floor(x / 16) * 65536 + Math.floor(z / 16)) ?? [], binaMi = (x, z) => kap(x, z).some((p) => icinde(x, z, p)), D = k.ayrinti?.duvarlar ?? [];
  const D2 = (x, z, d) => { let en = 1e9; for (let i = 1; i < d.length; i++) { const [ax, az] = d[i - 1], ex = d[i][0] - ax, ez = d[i][1] - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); en = Math.min(en, Math.hypot(ax + ex * t - x, az + ez * t - z)); } return en; };
  const binalar = () => k.binalar.map((b, i) => { const o = { id: k.id + ':' + i, taban: b.p, tur: b.tur }; for (const a of ['kat', 'cati', 'catiRenk', 'duvar', 'duvarRenk', 'anten', 'avlu', 'minare', 'minareBant', 'altRenk']) if (b[a] != null) o[a] = b[a]; const cx = b.p.reduce((s, q) => s + q[0], 0) / b.p.length, cz = b.p.reduce((s, q) => s + q[1], 0) / b.p.length; if (o.avlu == null && D.some((d) => D2(cx, cz, d) < 8)) o.avlu = false; return o; });
  const girdi = () => ({ ad: k.ad, x: k.x, z: k.z, yollar: Y.map((q) => q.n), cami: k.cami, okul: k.okul, binalar: binalar(), cesme: k.cesme ?? [], mezarlik: k.mezarlik ?? [], duvar: k.duvar ?? [], saha: k.saha ?? [], uslup: k.ayrinti?.uslup ?? null });
  return { k, y, yolda, binaMi, kap, girdi, zengin: ilce !== 'dogubayazit', ilce };
}
const DAD = { 1: 'taş', 2: 'briket', 3: 'sıva', 8: 'tuğla', 10: 'kerpiç', 12: 'beton', 15: 'çamur sıvalı taş', 5: 'saç', 48: 'paslı saç', 7: 'toprak dam' };
function kur(mod, g) {
  const girdi = g.girdi(), ur = mod.koyYapilariAdim(girdi, { y: g.y }, T, { mobil: MOBIL, yolMu: (x, z) => g.yolda(x, z), binaMi: g.binaMi, zengin: g.zengin, ilce: g.ilce }); let uzun = 0, r; const t0 = performance.now();
  do { const t = performance.now(); r = ur.next(); uzun = Math.max(uzun, performance.now() - t); } while (!r.done);
  const sure = performance.now() - t0, yapi = r.value, S = { ucgen: 0, ana: 0, cizim: 0, nan: 0, yolda: 0, yoldaYer: [], sure, uzun, duvar: {}, cati: {}, renk: new Set(), girdi, yapi }, malz = new Set();
  for (const m of yapi.grup.children) {
    if (!m.isMesh) continue; S.cizim++; malz.add(m.material); if (m.name !== 'koy_yapilari_ag') continue;
    const G = m.geometry, P = G.attributes.position.array, I = G.index.array, D = G.attributes.desen.array, C = G.attributes.color.array; S.ucgen += I.length / 3; S.ana += (G.userData.ana ?? I.length) / 3;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, A = Math.hypot(nx, ny, nz) / 2;
      if (!Number.isFinite(A)) { S.nan++; continue; }
      const d = D[I[i]] & 63, mx = (P[a] + P[b] + P[c]) / 3, my = (P[a + 1] + P[b + 1] + P[c + 1]) / 3, mz = (P[a + 2] + P[b + 2] + P[c + 2]) / 3;
      if (A > 1e-9 && DAD[d]) { const dik = Math.abs(ny) / (2 * A) < 0.3, H = dik ? S.duvar : ny > 0 ? S.cati : null; if (H && (dik ? d !== 5 && d !== 48 && d !== 7 && d !== 12 && A > 1.5 : (d === 5 || d === 48 || d === 7 || d === 12) && A > 4)) { H[DAD[d]] = (H[DAD[d]] ?? 0) + A; if (dik) S.renk.add(d * 4096 + (C[I[i + 2] * 3] >> 4) * 256 + (C[I[i + 2] * 3 + 1] >> 4) * 16 + (C[I[i + 2] * 3 + 2] >> 4)); } }
      const yy = g.y(mx, mz); // yola taşan: kaplamanın üstünde, yerden 3,2 m'ye kadar, hiçbir binanın tabanında (ya da 0,6 m saçağında) değil
      if (my - yy < 3.2 && my - yy > -0.2 && g.yolda(mx, mz, 0) && !g.kap(mx, mz).some((p) => icinde(mx, mz, p) || kenaraUzak(mx, mz, p) < 0.6)) { S.yolda++; S.yoldaYer.push([Math.round(mx * 10) / 10, Math.round(mz * 10) / 10, (my - yy).toFixed(2), d]); }
    }
  }
  S.malz = malz.size; return S;
}
const pay = (O) => { const t = Object.values(O).reduce((a, b) => a + b, 0) || 1; return Object.entries(O).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} %${Math.round((v / t) * 100)}`).join(', '); };
const sayim = (L, f) => { const o = {}; for (const b of L) { const k = f(b); if (k != null) o[k] = (o[k] ?? 0) + 1; } return o; };
let hata = 0; const TOP = { e: 0, y: 0 };
for (const [ilce, ad] of LISTE) {
  const g = girdiKur(ilce, ad), y = kur(yeniMod, g), e = eskiMod ? kur(eskiMod, g) : null, ev = y.girdi.binalar.filter((b) => b.tur === 'ev' || b.tur === 'ahir');
  console.log(`\n## ${ilce} · ${g.k.ad} (${Math.round(g.k.x)}, ${Math.round(g.k.z)}) · ${g.k.binalar.length} bina`);
  for (const [et, s] of [['önce ', e], ['sonra', y]]) if (s) console.log(`  ${et}: ${Math.round(s.ucgen)} üçgen (uzakta ${Math.round(s.ana)}) · ${s.cizim} çizim · ${s.malz} malzeme · ${Math.round(s.sure)} ms, en uzun adım ${s.uzun.toFixed(1)} · geçersiz ${s.nan} · yolda ${s.yolda} · ${s.renk.size} duvar rengi\n         duvar ${pay(s.duvar)}\n         çatı  ${pay(s.cati)}`);
  if (e) { const o = (y.ucgen / e.ucgen - 1) * 100, o2 = (y.ana / e.ana - 1) * 100; TOP.e += e.ucgen; TOP.y += y.ucgen; console.log(`  üçgen farkı %${o.toFixed(1)} (uzakta %${o2.toFixed(1)})`); if (process.env.YOLDA) console.log('  yolda:', y.yoldaYer.map((q) => q.join()).join(' '));
    if (y.nan || y.yolda > e.yolda || o > (MOBIL ? 5 : 25)) { hata++; console.log('  !! sınır aşıldı'); } }
  for (const b of ev) if (!b.gorunus && b.duvar) b.gorunus = { duvar: b.duvar, renk: (b.duvarRenk ?? '-').replace(/#(.).(.).(.)./, '#$1$2$3'), cati: b.cati ?? '-' }; // Esnemez: ayrıntı dosyasından
  if (ev.some((b) => b.gorunus)) { const L = ev.filter((b) => b.gorunus), N = Object.keys(L.reduce((o, b) => Object.assign(o, b.gorunus), {})); for (const a of N) console.log(`  ${a}: ${pay(sayim(L, (b) => b.gorunus[a] === undefined ? null : b.gorunus[a] === true ? 'var' : b.gorunus[a] || 'yok'))}`);
    let ayni = 0, kom = 0; const M = L.map((b) => [b.taban.reduce((s, q) => s + q[0], 0) / b.taban.length, b.taban.reduce((s, q) => s + q[1], 0) / b.taban.length, b.gorunus.duvar + b.gorunus.renk + b.gorunus.cati]); M.forEach((a, i) => { let en = 1e9, ej = -1; M.forEach((b, j) => { if (i !== j) { const d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d < en) { en = d; ej = j; } } }); if (en < 30) { kom++; if (M[ej][2] === a[2]) ayni++; } }); console.log(`  en yakın komşusuyla aynı görünen: ${ayni}/${kom}`); }
  for (const [et, S] of [['önce ', e], ['sonra', y]]) { // evlerin sıvalı ve renkli payı; yan yana üç taş ev (26 m içinde iki taş komşusu olan taş yapı)
    const H = S?.girdi.binalar.filter((b) => (b.tur === 'ev' || b.tur === 'ahir') && b.gorunus?.grup); if (!H?.length) continue; const E = H.filter((b) => b.tur === 'ev'), siv = E.filter((b) => /siva$/.test(b.gorunus.duvar)), renkli = siv.filter((b) => !['#ddd8cc', '#a8a7a1', '#a39279', '#b5a78e'].includes(b.gorunus.renk)), yz = (n) => Math.round((100 * n) / (E.length || 1));
    const T3 = H.filter((b) => /^(tas|camur|taskerpic)$/.test(b.gorunus.duvar)).map((b) => [b.taban.reduce((t, q) => t + q[0], 0) / b.taban.length, b.taban.reduce((t, q) => t + q[1], 0) / b.taban.length]), uc = T3.filter((q) => T3.filter((r) => r !== q && Math.hypot(r[0] - q[0], r[1] - q[1]) < 26).length > 1).length;
    console.log(`  ${et}: evlerin %${yz(siv.length)} sıvalı (badanalı ya da boyalı %${yz(siv.filter((b) => renkli.includes(b) || b.gorunus.renk === '#ddd8cc').length)}, renkli %${yz(renkli.length)}) · çıplak taşlı yapı ${T3.length}/${H.length}, üçlü öbekte ${uc}`);
  }
  if (CIZ) ciz(g, ad, [['once', e], ['sonra', y]]);
}
if (eskiMod) console.log(`\nTOPLAM üçgen ${Math.round(TOP.e)} → ${Math.round(TOP.y)} (%${((TOP.y / TOP.e - 1) * 100).toFixed(1)}) · ${hata ? hata + ' köyde sınır aşıldı' : 'sınır içinde'}`);

// ---------- işlemcide kaba çizim: köşe rengi × basit desen, tek güneş, gölge yok ----------
function png(f, W, H, R) {
  const ham = Buffer.alloc((W * 3 + 1) * H); for (let y = 0; y < H; y++) for (let x = 0; x < W * 3; x++) ham[y * (W * 3 + 1) + 1 + x] = R[y * W * 3 + x];
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; }), crc = (b) => { let c = -1; for (const v of b) c = crcT[(c ^ v) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const par = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length, 0); b.copy(o, 4); o.writeUInt32BE(crc(b), b.length + 4); return o; }, ih = Buffer.alloc(13); ih.writeUInt32BE(W, 0); ih.writeUInt32BE(H, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), par('IHDR', ih), par('IDAT', zlib.deflateSync(ham)), par('IEND', Buffer.alloc(0))]));
}
function ciz(g, ad, L) {
  const CIK = path.join(KOK, 'ciktilar/ilce-ev-koy'); fs.mkdirSync(CIK, { recursive: true });
  let cek = [];
  if (CIZ === 'oto') { let en = null; for (const q of g.girdi().yollar) for (let i = 1; i < q.length; i++) { const [x, z] = q[i - 1], [u, w] = q[i], B = Math.hypot(u - x, w - z); if (B < 5) continue; const s = g.k.binalar.filter((b) => { const d = Math.hypot(b.p[0][0] - u, b.p[0][1] - w); return d < 45 && d > 6; }).length; if (!en || s > en.s) en = { s, k: [u - ((u - x) / B) * 26, 1.8, w - ((w - z) / B) * 26], h: [u, 1.7, w] }; }
    cek = [['yol', en.k, en.h], ['yan', [en.h[0] + 24, 9, en.h[2] + 24], [en.h[0] - 6, 1, en.h[2] - 6]], ['genel', [en.h[0] - 60, 26, en.h[2] + 70], [en.h[0], 0, en.h[2]]]]; } else for (const c of CIZ.split(';')) { const [a, r] = c.split(':'), [k, h] = r.split('>').map((q) => q.split(',').map(Number)); cek.push([a, k, h]); }
  const W = 1200, H = 675, n2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (const [cad, k, h] of cek) for (const [et, s] of L) {
    if (!s) continue; const kam = new T.PerspectiveCamera(58, W / H, 0.2, 3000); kam.position.set(k[0], g.y(k[0], k[2]) + k[1], k[2]); kam.lookAt(h[0], g.y(h[0], h[2]) + h[1], h[2]); kam.updateMatrixWorld(); kam.updateProjectionMatrix();
    const VP = new T.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse).elements, Z = new Float32Array(W * H), R = new Uint8Array(W * H * 3), gun = new T.Vector3(0.45, 0.62, 0.64).normalize(); for (let i = 0; i < W * H; i++) { R[i * 3] = 176; R[i * 3 + 1] = 200; R[i * 3 + 2] = 226; }
    const cg = (V) => { const q = V.map((p) => { const w = VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]; return [(VP[0] * p[0] + VP[4] * p[1] + VP[8] * p[2] + VP[12]) / w, (VP[1] * p[0] + VP[5] * p[1] + VP[9] * p[2] + VP[13]) / w, w]; }); return q; };
    const ucgen = (V, C, d) => {
      let [A, B, Cc] = V; const w0 = V.map((p) => VP[3] * p[0] + VP[7] * p[1] + VP[11] * p[2] + VP[15]);
      if (w0.some((w) => w < 0.25)) { if (w0.every((w) => w < 0.25)) return; const K = [], KC = []; for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; if (w0[i] >= 0.25) { K.push(V[i]); KC.push(C[i]); } if (w0[i] >= 0.25 !== w0[j] >= 0.25) { const t = (0.2501 - w0[i]) / (w0[j] - w0[i]); K.push(V[i].map((q, c) => q + (V[j][c] - q) * t)); KC.push(C[i].map((q, c) => q + (C[j][c] - q) * t)); } } for (let i = 1; i < K.length - 1; i++) ucgen([K[0], K[i], K[i + 1]], [KC[0], KC[i], KC[i + 1]], d); return; }
      const q = cg(V), X = q.map((a) => (a[0] * 0.5 + 0.5) * W), Y = q.map((a) => (0.5 - a[1] * 0.5) * H), al = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (al > -1e-9) return; // arka yüz çizilmez: ters yüz burada da görünür
      const ex = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], ey = [Cc[0] - A[0], Cc[1] - A[1], Cc[2] - A[2]], n = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]], LL = Math.hypot(...n) || 1; n[0] /= LL; n[1] /= LL; n[2] /= LL;
      const isik = 0.52 + 0.2 * n[1] + 0.85 * Math.max(0, n[0] * gun.x + n[1] * gun.y + n[2] * gun.z), tL = Math.hypot(n[0], n[2]) || 1, tx = -n[2] / tL, tz = n[0] / tL, dik = Math.abs(n[1]) < 0.72;
      for (let y = Math.max(0, Math.floor(Math.min(...Y))); y <= Math.min(H - 1, Math.ceil(Math.max(...Y))); y++) for (let x = Math.max(0, Math.floor(Math.min(...X))); x <= Math.min(W - 1, Math.ceil(Math.max(...X))); x++) {
        let a = ((X[1] - x - 0.5) * (Y[2] - y - 0.5) - (X[2] - x - 0.5) * (Y[1] - y - 0.5)) / al, b = ((X[2] - x - 0.5) * (Y[0] - y - 0.5) - (X[0] - x - 0.5) * (Y[2] - y - 0.5)) / al, c = 1 - a - b; if (a < 0 || b < 0 || c < 0) continue;
        a /= q[0][2]; b /= q[1][2]; c /= q[2][2]; const iz = a + b + c, i = y * W + x; if (iz <= Z[i]) continue; Z[i] = iz; a /= iz; b /= iz; c /= iz;
        const px = a * A[0] + b * B[0] + c * Cc[0], py = a * A[1] + b * B[1] + c * Cc[1], pz = a * A[2] + b * B[2] + c * Cc[2], u = dik ? px * tx + pz * tz : px, v = dik ? py : pz; let r = [0, 1, 2].map((e) => a * C[0][e] + b * C[1][e] + c * C[2][e]), m = 1;
        const tas = () => { const s = Math.floor(v / 0.2), o = n2(s, 3) * 0.3, fu = (u + o) / 0.34, f = fu - Math.floor(fu), g2 = v / 0.2 - s; return (0.7 + 0.55 * n2(Math.floor(fu), s)) * (Math.min(f, 1 - f) < 0.07 || g2 < 0.12 ? 0.6 : 1); };
        if (d >= 16 && d < 32) { const e = Math.min(r[0], 1 - r[0], r[1], 1 - r[1]), cer = [[0.8, 0.8, 0.76], [0.05, 0.16, 0.42], [0.2, 0.1, 0.05], [0.1, 0.2, 0.12]][(d - 16) % 4]; r = e < 0.08 || Math.abs(r[0] - 0.5) < 0.035 ? cer : [0.03, 0.04, 0.055]; }
        else if (d >= 32) r = ({ 0: [0.2, 0.11, 0.05], 1: [0.17, 0.22, 0.27], 2: [0.05, 0.16, 0.42], 3: [0.17, 0.11, 0.06], 6: [0.07, 0.16, 0.1], 7: [0.16, 0.06, 0.04] })[d - 32] ?? [0.3, 0.3, 0.3];
        else if (d === 1 || d === 14) m = tas(); else if (d === 2) { const s = Math.floor(v / 0.2), fu = u / 0.4 + (s & 1) * 0.5, f = fu - Math.floor(fu); m = (0.85 + 0.25 * n2(Math.floor(fu), s)) * (Math.min(f, 1 - f) < 0.03 || v / 0.2 - s < 0.07 ? 0.72 : 1); }
        else if (d === 5 || d === 48) { if (d === 48 && n2(Math.floor(px * 0.8), Math.floor(pz * 0.8)) < 0.4) r = [0.17, 0.09, 0.05]; const s = dik ? u : Math.abs(n[0]) > Math.abs(n[2]) ? pz : px; m = 0.9 + 0.16 * Math.sin(s * 25) * Math.min(1, 25 * iz); } else if (d === 7) m = 0.8 + 0.35 * n2(Math.floor(px * 3), Math.floor(pz * 3)); else if (d === 15) m = n2(Math.floor(u * 0.9), Math.floor(v * 1.3)) < 0.45 ? tas() * 0.75 : 1; else if (d === 10) { const s = Math.floor(v / 0.13); m = 0.9 + 0.2 * n2(s, Math.floor(u / 0.34)); }
        for (let e = 0; e < 3; e++) R[i * 3 + e] = Math.min(255, 255 * Math.pow(Math.max(0, r[e] * m * isik * 1.15), 1 / 2.2));
      }
    };
    { const N = 60, S = 6; for (let i = -N; i < N; i++) for (let j = -N; j < N; j++) { const x = h[0] + i * S, z = h[2] + j * S, P = (a, b) => [a, g.y(a, b) - 0.02, b], yol = g.yolda(x + 3, z + 3, 0), c = yol ? [0.36, 0.3, 0.22] : [0.38 + 0.04 * n2(i, j), 0.3, 0.19], K = [P(x, z), P(x, z + S), P(x + S, z + S), P(x + S, z)]; ucgen([K[0], K[1], K[2]], [c, c, c], 0); ucgen([K[0], K[2], K[3]], [c, c, c], 0); } }
    s.yapi.guncelle?.(0, kam); for (const m of s.yapi.grup.children) { if (m.name !== 'koy_yapilari_ag') continue; const G = m.geometry, P = G.attributes.position.array, I = G.index.array, D = G.attributes.desen.array, C = G.attributes.color.array, n = Math.min(I.length, G.drawRange.count), sp = G.boundingSphere; if (Math.hypot(sp.center.x - k[0], sp.center.z - k[2]) - sp.radius > 500) continue;
      for (let i = 0; i < n; i += 3) { const V = [0, 1, 2].map((e) => [P[I[i + e] * 3], P[I[i + e] * 3 + 1], P[I[i + e] * 3 + 2]]), K = [0, 1, 2].map((e) => [C[I[i + e] * 3] / 255, C[I[i + e] * 3 + 1] / 255, C[I[i + e] * 3 + 2] / 255]); ucgen(V, K, D[I[i]] & 63); } }
    const f = path.join(CIK, `${ad}-${cad}-${et}${MOBIL ? '-mobil' : ''}.png`); png(f, W, H, R); console.log('  →', f, `kamera ${k.map((q) => Math.round(q * 10) / 10)} → ${h.map((q) => Math.round(q * 10) / 10)}`);
  }
}
