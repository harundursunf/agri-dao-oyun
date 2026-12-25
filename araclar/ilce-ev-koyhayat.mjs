// Köy çevresi denemesi (tarayıcısız): koy-hayati.js + koy-zemin.js, gerçek köy verisi ve arazisiyle.
// Kullanım: node araclar/ilce-ev-koyhayat.mjs [ilçe|hepsi] [köy] [--mobil] [--kis] [--eski] [--yer] [--ayrinti]
//   Köy verilmezse ilçe-ev-yer.mjs'in seçtiği iki köy (önce/sonra karelerinin yeri), Doğubayazıt'ta Esnemez; ilçe verilmezse hepsi (ilçe başına ayrı süreç).
//   Tür başına sayı yan yana, çizim ve üçgen; kusur sayımı (hedef 0): yola, kapı önüne, binaya, engele, patikaya, birbirine giren eşya; havada duran.
//   --eski: HEAD'deki koy-hayati.js ile önce/sonra kıyası · --kare: o karede görülecek eşya ve hayvan (sağ/sol, uzaklık) · --bak=x,z,yön: kare yeri olarak burası (en yakın köy) · --ayrinti: kusurları tek tek yaz
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawnSync } from 'node:child_process'; import { pathToFileURL } from 'node:url';
import * as THREE from '../ornek/lib/three.module.js';
import { koseleriYumusat } from '../ornek/yol-yumusat.js';
const KOK = path.join(import.meta.dirname, '..'), OR = path.join(KOK, 'ornek'), A = process.argv.slice(2), bay = (b) => A.includes('--' + b), [ILCE = 'hepsi', KOY = null] = A.filter((a) => !a.startsWith('--'));
const ILCELER = ['dogubayazit', 'merkez', 'taslicay', 'diyadin', 'eleskirt', 'hamur', 'tutak', 'patnos'], mobil = bay('mobil'), kis = bay('kis');
if (ILCE !== 'hepsi' && !ILCELER.includes(ILCE)) { console.error('ilçe: ' + ILCELER.join(', ')); process.exit(1); }
if (ILCE === 'hepsi') { // ilçe modülü adresten okunur: her ilçe ayrı süreçte, sonuç birleştirilir
  const T = []; for (const i of ILCELER) { const c = spawnSync(process.execPath, [import.meta.filename, i, ...A.filter((a) => a.startsWith('--')), '--json'], { encoding: 'utf8', maxBuffer: 1e8 }), j = c.stdout.split('\n').find((l) => l.startsWith('[{')); if (!j) { console.error(i, c.stderr.slice(-600)); process.exit(2); } T.push(...JSON.parse(j)); }
  dok(T); process.exit(T.some((s) => Object.values(s.kusur).some(Boolean)) ? 1 : 0);
}
globalThis.location = new URL(`http://x/?ilce=${ILCE}`);
const BAK = A.find((a) => a.startsWith('--bak='))?.slice(6).split(',').map(Number), KARE = BAK ? [BAK] : [...execFileSync(process.execPath, [path.join(import.meta.dirname, 'ilce-ev-yer.mjs'), ILCE], { encoding: 'utf8', maxBuffer: 1e7 }).matchAll(/"koy\d:([-\d.]+),([-\d.]+),([-\d.]+)"/g)].map((m) => m.slice(1).map(Number)); // koy1, koy2: [x, z, yön]
globalThis.__agridaHavaU = undefined; const uy = console.warn, bi = console.info; console.warn = console.info = () => {}; // doku yüklenemedi uyarıları (tarayıcı yok)
const { AYAR } = await import('../ornek/sahne.js'); AYAR.mobil = mobil;
const { TARLA_U } = await import('../ornek/tarla-ortu.js'); TARLA_U.mevsim.value = kis ? 3 : 1;
if (kis && globalThis.__agridaHavaU) globalThis.__agridaHavaU.kar.value = 1;
const Y = await import('../ornek/koy-yapilari.js'), Z = await import('../ornek/koy-zemin.js'), YENI = await import('../ornek/koy-hayati.js');
let ESKI = null;
if (bay('eski')) { // HEAD'deki hâli geçici klasöre, içe aktarmaları ornek/'e çevrilerek
  const g = fs.mkdtempSync(path.join(process.env.TEMP ?? KOK, 'koyhayat-')), f = path.join(g, 'eski.mjs'), kok = pathToFileURL(OR + path.sep).href;
  fs.writeFileSync(f, execFileSync('git', ['show', 'HEAD:ornek/koy-hayati.js'], { cwd: KOK, encoding: 'utf8', maxBuffer: 1e8 }).replace(/(from |import\()'\.\//g, `$1'${kok}`)); ESKI = await import(pathToFileURL(f).href); fs.rmSync(g, { recursive: true, force: true });
}

const PAY = 0.8, GEN = (y) => y.gen ?? (y.tur === 'ana' ? 9 : y.tur === 'ara' ? 6.6 : y.tur === 'sokak' ? 5 : y.yuzey === 'stabilize' ? 4.6 : 3.6); // koyler.js ile aynı
const icinde = (x, z, p) => { let ic = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, d] = p[j]; if ((b > z) !== (d > z) && x < ((c - a) * (z - b)) / (d - b) + a) ic = !ic; } return ic; };
const dizin = (L, G = 16) => { const K = new Map(); for (const p of L) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, z); d = Math.max(d, z); } for (let i = Math.floor(a / G); i <= Math.floor(b / G); i++) for (let j = Math.floor(c / G); j <= Math.floor(d / G); j++) { const k = i * 1e5 + j; if (!K.has(k)) K.set(k, []); K.get(k).push(p); } } return (x, z) => !!K.get(Math.floor(x / G) * 1e5 + Math.floor(z / G))?.some((p) => icinde(x, z, p)); };

function ilceOku(ilce) {
  const V = path.join(OR, 'veri', ilce === 'dogubayazit' ? '' : ilce), J = (f) => JSON.parse(fs.readFileSync(path.join(V, f), 'utf8')), veri = J('koyler.json');
  if (fs.existsSync(path.join(V, 'koy/dizin.json'))) for (const ad of J('koy/dizin.json')) { const a = J(`koy/${ad}.json`), k = veri.koyler.find((q) => q.id === a.id); if (!k) continue; if (a.ekBinalar) { if (!k.ayrinti) k.binalar.push(...a.ekBinalar); continue; }
    k.binalar = a.binalar; k.ayrinti = a; k.duvar = [...(k.duvar ?? []), ...(a.duvarlar ?? [])]; for (const q of ['cesme', 'cami', 'okul']) if (a[q]?.length) k[q] = a[q];
    if (a.osmYolSil?.length) veri.yollar = veri.yollar.filter((y) => !a.osmYolSil.some(([x, z]) => Math.abs(y.n[0][0] - x) < 0.05 && Math.abs(y.n[0][1] - z) < 0.05)); veri.yollar.push(...(a.yollar ?? [])); }
  const K = veri.karo, NN = K.n * K.n, b = fs.readFileSync(path.join(V, 'koyler.bin')), H = new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)), no = new Map(K.liste.map(([i, j], q) => [i * 1e4 + j, q]));
  const y = (x, z) => { const ti = Math.floor((x - K.x0) / K.boy), tj = Math.floor((z - K.z0) / K.boy), q = no.get(ti * 1e4 + tj); if (q === undefined) return 0; const fx = (x - K.x0 - ti * K.boy) / K.adim, fz = (z - K.z0 - tj * K.boy) / K.adim, i = Math.min(K.n - 2, Math.floor(fx)), j = Math.min(K.n - 2, Math.floor(fz)), u = fx - i, v = fz - j, h = (a, c) => 1000 + H[q * NN + (j + c) * K.n + i + a] / 10, a = h(0, 0), c = h(1, 0), d = h(0, 1), e = h(1, 1); return u + v <= 1 ? a + (c - a) * u + (d - a) * v : e + (d - e) * (1 - u) + (c - e) * (1 - v); };
  const yollar = koseleriYumusat(veri.yollar.filter((q) => q.n?.length > 1)).map((q) => ({ ...q, gen: GEN(q) })), kova = new Map();
  for (const q of yollar) for (let i = 1; i < q.n.length; i++) { const [ax, az] = q.n[i - 1], [bx, bz] = q.n[i], p = q.gen / 2 + 6; for (let a = Math.floor((Math.min(ax, bx) - p) / 40); a <= Math.floor((Math.max(ax, bx) + p) / 40); a++) for (let c = Math.floor((Math.min(az, bz) - p) / 40); c <= Math.floor((Math.max(az, bz) + p) / 40); c++) { const k = a * 1e5 + c; if (!kova.has(k)) kova.set(k, []); kova.get(k).push([ax, az, bx, bz, q.gen / 2]); } }
  const yolD = (x, z) => { let en = 99; for (const [ax, az, bx, bz, r] of kova.get(Math.floor(x / 40) * 1e5 + Math.floor(z / 40)) ?? []) { const ex = bx - ax, ez = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1))); en = Math.min(en, Math.hypot(ax + ex * t - x, az + ez * t - z) - r); } return en; };
  const cam = new Map(); for (const m of veri.camurlar ?? []) for (let i = Math.floor((m[0] - m[2]) / 60); i <= Math.floor((m[0] + m[2]) / 60); i++) for (let j = Math.floor((m[1] - m[2]) / 60); j <= Math.floor((m[1] + m[2]) / 60); j++) { const k = i * 1e5 + j; if (!cam.has(k)) cam.set(k, []); cam.get(k).push(m); }
  const camur = (x, z) => { let v = 0; for (const m of cam.get(Math.floor(x / 60) * 1e5 + Math.floor(z / 60)) ?? []) { const d = Math.hypot(x - m[0], z - m[1]); if (d < m[2]) v = Math.max(v, 1 - d / m[2]); } return v; };
  return { veri, yollar, yolD, zemin: { y, gorunurY: y, camur, zeminTuru: (x, z) => (camur(x, z) > 0.3 ? 'camur' : yolD(x, z) < 0.2 ? 'toprak' : 'cayir') } };
}
const say = (g) => { let cizim = 0, ucgen = 0, tam = 0; g.traverse((n) => { if (!n.isMesh || !n.geometry) return; cizim++; const L = n._drawRanges; if (n.isBatchedMesh) { for (const q of n._instanceInfo) if (q.active) { const u = n._geometryInfo[q.geometryIndex].count / 3; tam += u; if (q.visible) ucgen += u; } } else { const u = (n.geometry.index?.count ?? n.geometry.attributes.position.count) / 3 * (n.isInstancedMesh ? n.count : 1); ucgen += u; tam += u; } }); return { cizim, ucgen: Math.round(ucgen), tam: Math.round(tam) }; };

const satirlar = [];
for (const ilce of [ILCE]) {
  const D = ilceOku(ilce), yakin = ([x, z]) => D.veri.koyler.reduce((a, k) => { const d = k.binalar.length ? Math.min(...k.binalar.map((b) => Math.hypot(b.p[0][0] - x, b.p[0][1] - z))) : 1e9; return d < a[1] ? [k, d] : a; }, [null, 1e9])[0]; let L;
  if (KOY) L = D.veri.koyler.filter((k) => k.ad?.toLocaleLowerCase('tr') === KOY.toLocaleLowerCase('tr'));
  else if (ilce === 'dogubayazit' && !BAK) L = D.veri.koyler.filter((k) => k.ad === 'Esnemez');
  else L = KARE.map(yakin);
  if (!L.length) { console.log('köy yok: ' + KOY); process.exit(1); }
  for (const k of L) {
    const taban = k.binalar.map((b) => b.p), binaMi = dizin(taban), yolMu = (x, z, p = PAY) => D.yolD(x, z) < p, yollar = D.yollar.filter((y) => y.n.some(([x, z]) => Math.hypot(x - k.x, z - k.z) < 900)).map((y) => y.n);
    const girdiAl = () => ({ ad: k.ad, x: k.x, z: k.z, yollar, cami: k.cami, okul: k.okul, binalar: k.binalar.map((b, i) => { const { p, ...o } = b; return { id: k.id + ':' + i, taban: p, ...o }; }), cesme: k.cesme ?? [], mezarlik: k.mezarlik ?? [], duvar: k.duvar ?? [], saha: k.saha ?? [], uslup: k.ayrinti?.uslup ?? null });
    globalThis.document = { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) }) }; // bayrak dokusu için
    const girdi = girdiAl(), yapi = Y.koyYapilariKur(girdi, D.zemin, THREE, { mobil, yolMu: (x, z) => yolMu(x, z), binaMi }), engel = dizin(yapi.engeller.map((p) => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]])));
    delete globalThis.document;
    const uz = k.binalar.map((b) => Math.hypot(b.p[0][0] - k.x, b.p[0][1] - k.z)).sort((a, b) => a - b), R = Math.min(Math.max(220, (uz[Math.floor(uz.length * 0.9)] ?? 0) + 40) + 60, 260 + 30 * Math.sqrt(k.binalar.length)) - 20;
    const yer = Z.koyZeminKur({ x: k.x, z: k.z, R, zemin: D.zemin, mobil, binalar: k.binalar, yolMu, binaMi }), sec = { mobil, yolMu: (x, z) => yolMu(x, z), binaMi, saatAl: () => 12 };
    const eski = ESKI?.koyHayatiKur(girdiAl(), D.zemin, THREE, sec), t0 = performance.now(), yeni = YENI.koyHayatiKur(girdi, D.zemin, THREE, sec), sure = performance.now() - t0, b = yeni.bilgi, t1 = performance.now(), hep = yeni.hepsiniPlanla?.() ?? { esya: [], patika: [], yuva: [] }, planMs = performance.now() - t1, E = hep.esya, yuva = {}; for (const y of hep.yuva) yuva[y.tur] = (yuva[y.tur] ?? 0) + 1;
    const E0 = E, Emev = E.filter((e) => (kis ? e.m !== 1 : e.m !== 2));
    // kamera köyün en kalabalık yerinde: o sırada çizilen
    const kr = KARE.find((q) => yakin(q) === k); let enY = [k.x, k.z], enN = -1; if (kr) enY = [kr[0], kr[1]]; else for (const e of E) { const n = E.reduce((a, q) => a + (Math.hypot(q.x - e.x, q.z - e.z) < 45), 0); if (n > enN) { enN = n; enY = [e.x, e.z]; } }
    const kam = { position: { x: enY[0], y: D.zemin.y(...enY) + 2, z: enY[1] } }; for (let i = 0; i < 12; i++) { yeni.guncelle(0.016, kam, 0); eski?.guncelle(0.016, kam, 0); } let kare = performance.now(); for (let i = 0; i < 200; i++) yeni.guncelle(0.016, kam, 0); kare = (performance.now() - kare) / 200;
    // kusurlar: eşyanın tabanı sekiz noktadan yoklanır
    const kusur = { yol: 0, kapi: 0, bina: 0, engel: 0, patika: 0, cakisan: 0, hava: 0, sira: 0 }, not = [], ekle = (t, e, m = '') => { kusur[t]++; not.push(`${t} ${e.tur} ${e.x.toFixed(1)},${e.z.toFixed(1)} ${m}`); };
    const N = (e) => { const c = Math.cos(e.yon), s = Math.sin(e.yon), q = []; for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) q.push([e.x + u * e.a * c + v * e.b * s, e.z - u * e.a * s + v * e.b * c]); return q; }; // yerel x: (cos, −sin), yerel z: (sin, cos)
    for (const e of E) { const q = N(e);
      if (q.some(([x, z]) => D.yolD(x, z) < 0.3)) ekle('yol', e); if (q.some(([x, z]) => binaMi(x, z))) ekle('bina', e); if (q.some(([x, z]) => engel(x, z))) ekle('engel', e);
      for (const w of girdi.binalar) { const d = w.kapi; if (!d || Math.abs(d.x - e.x) > 9 || Math.abs(d.z - e.z) > 9) continue; if (q.some(([x, z]) => { const on = (x - d.x) * d.nx + (z - d.z) * d.nz, yan = Math.abs((x - d.x) * -d.nz + (z - d.z) * d.nx); return on > -0.2 && on < 2 && yan < d.w / 2 + 0.3; })) { ekle('kapi', e); break; } }
      if (e.tur !== 'saman' && hep.patika.some((p) => { for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], ex = bx - ax, ez = bz - az, L2 = ex * ex + ez * ez || 1; for (const [x, z] of q) { const t = Math.min(1, Math.max(0, ((x - ax) * ex + (z - az) * ez) / L2)); if (Math.hypot(ax + ex * t - x, az + ez * t - z) < 0.45) return true; } } return false; })) ekle('patika', e);
      const fark = Math.max(...q.map(([x, z]) => { const dx = x - e.x, dz = z - e.z, c = Math.cos(e.yon), s = Math.sin(e.yon); return e.y + (dx * c - dz * s) * e.mx + (dx * s + dz * c) * e.mz - D.zemin.y(x, z); })); if (fark > 0.25) ekle('hava', e, fark.toFixed(2)); }
    for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) if (E[i].tur !== 'saman' && E[j].tur !== 'saman' && Math.hypot(E[i].x - E[j].x, E[i].z - E[j].z) < 0.85 * (Math.min(E[i].a, E[i].b) + Math.min(E[j].a, E[j].b))) ekle('cakisan', E[i], E[j].tur);
    // aynı köy uzak uçtan gelinerek planlanınca eşya aynı mı (sıraya bağlı olmasın)
    { const ikiz = YENI.koyHayatiKur(girdi, D.zemin, THREE, sec), u = k.binalar.at(-1).p[0]; for (let i = 0; i < 40; i++) ikiz.guncelle(0.016, { position: { x: u[0], y: 0, z: u[1] } }, 0); const A2 = new Set((ikiz.hepsiniPlanla?.().esya ?? []).map((e) => e.tur + e.x + e.z)); for (const e of E) if (!A2.has(e.tur + e.x + e.z)) ekle('sira', e); ikiz.dispose(); }
    // karede ne görülür: bakış yönünde ±38°, 60 m
    const [bx, bz] = enY, by = kr?.[2] ?? 0, gor = (x, z) => { const dx = x - bx, dz = z - bz, u = Math.hypot(dx, dz), on = dx * Math.sin(by) + dz * Math.cos(by), yan = dx * Math.cos(by) - dz * Math.sin(by); return u < 60 && u > 1.5 && on / u > 0.79 ? [u, yan > 0 ? 'sol' : 'sağ'] : null; };
    const kare2 = [...Emev.map((e) => [e.tur, gor(e.x, e.z)]), ...hep.yuva.map((y) => [y.tur + '*', gor(y.x, y.z)])].filter((q) => q[1]).sort((a, b) => a[1][0] - b[1][0]).map(([t, [u, y]]) => `${t} ${y} ${u.toFixed(0)}m`);
    const OT = E.filter((e) => e.tur === 'yigin' || e.tur === 'otKume');
    // en iyi bakış: yolda durup 6–40 m önünde (±35°) en çok iri eşya ve hayvan görülen yer; arada bina varsa sayılmaz
    let iyi = null; if (bay('kare')) { const H2 = [...Emev.map((e) => [e.x, e.z, { yigin: 3, agil: 6, otKume: 1, balyaBranda: 2, saman: 0 }[e.tur] ?? 1, e.tur]), ...hep.yuva.map((y) => [y.x, y.z, y.tur === 'inek' ? 1 : 0.3, y.tur + '*'])];
      for (const y of yollar) for (let i = 1; i < y.length; i++) { const [px, pz] = y[i]; if (Math.hypot(px - k.x, pz - k.z) > R) continue; const Yk = H2.map(([x, z, w, t]) => [x - px, z - pz, w, t]).filter(([x, z]) => { const u = Math.hypot(x, z); return u < 40 && u > 6 && ![0.25, 0.5, 0.75, 0.9].some((f) => binaMi(px + x * f, pz + z * f)); });
        for (let a = 0; a < 12; a++) { const yy = a * 0.5236, G = Yk.filter(([x, z]) => (x * Math.sin(yy) + z * Math.cos(yy)) / Math.hypot(x, z) > 0.82), n = G.reduce((t, q) => t + q[2], 0); if (!iyi || n > iyi.n) iyi = { n, x: +px.toFixed(1), z: +pz.toFixed(1), yon: +(yy > Math.PI ? yy - 2 * Math.PI : yy).toFixed(3), ne: Object.entries(G.reduce((t, q) => ((t[q[3]] = (t[q[3]] ?? 0) + 1), t), {})).map(([t, c]) => (c > 1 ? c + ' ' : '') + t).join(', ') }; } } }
    // evin önünde ya da yanında (yoldan görülen yüzde) en az bir eşyası ya da hayvanı olan evler
    const kapili = girdi.binalar.filter((q) => q.kapi && q.tur !== 'cami' && q.tur !== 'okul'), onu = kapili.filter((q) => { const d = q.kapi, u = Math.max(...q.taban.map(([x, z]) => Math.abs((x - d.x) * -d.nz + (z - d.z) * d.nx))) + 6; return [...Emev.filter((e) => e.tur !== 'saman'), ...hep.yuva].some((e) => { const n = (e.x - d.x) * d.nx + (e.z - d.z) * d.nz; return n > -4 && n < 11 && Math.abs((e.x - d.x) * -d.nz + (e.z - d.z) * d.nx) < u; }); }).length;
    const tur = {}; for (const e of Emev) tur[e.tur] = (tur[e.tur] ?? 0) + 1; const eb = eski?.bilgi;
    satirlar.push({ iyi, enUzun: hep.enUzun, onu: onu / kapili.length, yuz: (hep.yuz ?? []).filter(Boolean).length / (hep.yuz?.length || 1), yiginN: OT.length, brandali: OT.length / kapili.length, renkler: [0, 1, 2, 3].map((v) => OT.filter((e) => e.tur === 'yigin' && e.v === v).length).join('/') + ' ' + OT.filter((e) => e.tur === 'otKume' || e.v > 3).length, kalaba: OT.filter((e) => OT.filter((q) => q !== e && Math.hypot(q.x - e.x, q.z - e.z) < 9).length > 1).length, kare2, kareYer: kr, eN: Emev.length, yuva, planMs, patika: hep.patika.length, evS: girdi.binalar.filter((q) => q.kapi).length, yerU: say(yer.grup), ilce, ad: k.ad, bina: k.binalar.length, ahir: k.binalar.filter((q) => q.tur === 'ahir').length, dagilim: yapi.bilgi.dagilim, tur, b, eb, kusur, not, sure, kare, yeni: say(yeni.grup), eski: eski && say(eski.grup), yapi: say(yapi.grup), yer: enY });
    yeni.dispose(); eski?.dispose(); yapi.dispose(); yer.dispose();
  }
}
if (bay('json')) console.log(JSON.stringify(satirlar)); else dok(satirlar);
console.error('bellek', Math.round(process.memoryUsage().rss / 1e6), 'MB'); process.exit(satirlar.some((s) => Object.values(s.kusur).some(Boolean)) ? 1 : 0);

function dok(satirlar) {
const yaz = (ad, f, w = 9) => console.log(ad.padEnd(20) + satirlar.map((s) => String(f(s) ?? '').padStart(w)).join(''));
yaz('', (s) => s.ilce.slice(0, 8)); yaz('', (s) => s.ad.slice(0, 8)); yaz('bina', (s) => s.bina); yaz('ahır', (s) => s.ahir);
console.log(`--- koy-yapilari.js (üçgen)`); for (const t of ['avlu', 'tezek', 'ot_yigini', 'diger']) yaz(t, (s) => s.dagilim[t] ?? 0);
console.log('--- hayvan ve köylü' + (satirlar[0].eb ? ' (önce→sonra)' : '')); for (const t of ['koyun', 'inek', 'tavuk', 'kaz', 'esek', 'kopek', 'koylu']) yaz(t, (s) => (s.eb ? s.eb[t] + '→' : '') + s.b[t]);
const turler = [...new Set(satirlar.flatMap((s) => Object.keys(s.tur)))]; if (turler.length) { console.log('--- eşya (köyün tamamı)'); for (const t of turler) yaz(t, (s) => s.tur[t] ?? 0); yaz('ev başına', (s) => (s.eN / s.bina).toFixed(2)); yaz('kapılı ev', (s) => s.evS); yaz('önünde bir şey %', (s) => (s.onu * 100).toFixed(0)); yaz('yol yüzü dolu %', (s) => (s.yuz * 100).toFixed(0)); yaz('ot yığını', (s) => s.yiginN); yaz('  ev başına', (s) => s.brandali.toFixed(2)); yaz('  kir/mav/yeş/hak açık', (s) => s.renkler, 16); yaz('  9 m içinde 3+', (s) => s.kalaba); yaz('patika', (s) => s.patika); console.log('--- avlu hayvanı yuvası (köyün tamamı; aynı anda havuz kadarı görünür)'); for (const t of ['tavuk', 'horoz', 'kaz', 'inek', 'buzagi', 'kopek']) yaz(t, (s) => s.yuva[t] ?? 0); }
console.log(`--- yük (kamera köyün en dolu yerinde${mobil ? ', telefon' : ''})`); yaz('çizim', (s) => (s.eski ? s.eski.cizim + '→' : '') + s.yeni.cizim); yaz('üçgen (çizilen)', (s) => (s.eski ? s.eski.ucgen + '→' : '') + s.yeni.ucgen, 13); yaz('kurulum ms', (s) => s.sure.toFixed(0)); yaz('plan ms/ev', (s) => (s.planMs / s.bina).toFixed(2)); yaz('en uzun adım ms', (s) => (s.enUzun ?? 0).toFixed(1)); yaz('kare ms', (s) => s.kare.toFixed(2));
console.log('--- kusur (hedef 0)'); for (const t of Object.keys(satirlar[0].kusur)) yaz(t, (s) => s.kusur[t]);
if (bay('ayrinti')) for (const s of satirlar) if (s.not.length) console.log(`${s.ad}: ` + s.not.slice(0, 40).join(' · '));
if (bay('kare')) for (const s of satirlar) console.log(`${s.ilce} ${s.ad} (${(s.kareYer ?? s.yer).map((v) => +v.toFixed(2)).join(', ')}): ${s.kare2.length} · ${s.kare2.slice(0, 30).join(', ')}` + (s.iyi ? `\n    en iyi bakış ${s.iyi.x}, ${s.iyi.z}, ${s.iyi.yon}: ${s.iyi.ne}` : ''));
console.log('kusur toplam', satirlar.reduce((a, s) => a + Object.values(s.kusur).reduce((p, q) => p + q, 0), 0));
}
