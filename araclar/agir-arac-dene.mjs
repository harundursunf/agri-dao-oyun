// Ağır araçların (kamyon, otobüs) tarayıcısız denetimi: bütçe, sözleşme, ölçü, bozuk üçgen, ters yüz, havada duran parça, teker boşluğu,
// sürücünün yetişmesi, kabinden görüş, yük ve kapı işlevleri. Araç başına birkaç saniye.
//   node araclar/agir-arac-dene.mjs <tur:ad | dosya> …            masaüstü, mobil ve sade; hepsi denetlenir
//   node araclar/agir-arac-dene.mjs --kip=masaustu|mobil|sade …   yalnız bir sürüm        --ada: bütün kopuk parçaları yaz (yoksa ilk 14)
//   node araclar/agir-arac-dene.mjs --kiyas [tur:ad …]            sürücü yeri ve görüş tablosu (yazılanlar + pikap, kamyonet, minibus, makam)
//   node araclar/agir-arac-dene.mjs --titrer …                    aynı yüzeye üst üste binen parçaları da ara (titreyen yüzey; daha yavaş)
import fs from 'node:fs'; import path from 'node:path'; import { registerHooks } from 'node:module';
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: new URL('../ornek/lib/three.module.js', import.meta.url).href, shortCircuit: true } : s.startsWith('three/addons/') ? { url: new URL('../ornek/lib/jsm/' + s.slice(13), import.meta.url).href, shortCircuit: true } : n(s, c)) });
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => vekil(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }), addEventListener() {} };
globalThis.requestAnimationFrame ??= () => 0; globalThis.Path2D ??= class {}; console.warn = () => {};
const KOK = path.join(import.meta.dirname, '..'), T = await import(new URL('../ornek/lib/three.module.js', import.meta.url).href);
const arg = process.argv.slice(2), bay = (a) => arg.includes(a), kipler = (arg.find((a) => a.startsWith('--kip='))?.slice(6) ?? 'masaustu,mobil,sade').split(','), adlar = arg.filter((a) => !a.startsWith('--'));
const BUTCE = { masaustu: [12, 110000], mobil: [12, 40000], sade: [12, 40000] };
let sorun = 0; const yaz = (ok, ad, ek = '') => { if (!ok) sorun++; console.log(`  ${ok ? 'tamam' : 'HATA '} ${ad.padEnd(38)} ${ek}`); }, not = (ad, ek) => console.log(`  not   ${ad.padEnd(38)} ${ek}`), f2 = (v) => (+v).toFixed(2), f3 = (v) => (+v).toFixed(3), yer = (p) => `(${f2(p.x)}, ${f2(p.y)}, ${f2(p.z)})`;

const modul = {}; async function kur(ad, kip) {
  const t = ad.startsWith('tur:'), d = t ? 'araclar-modeller' : ad, m = (modul[d] ??= await import(new URL(`../ornek/${d}.js`, import.meta.url).href)), sec = kip === 'mobil' ? { mobil: true } : kip === 'sade' ? { ic: false } : {};
  return t ? m.aracModeliOlustur(ad.slice(4), sec) : (m[Object.keys(m).find((k) => /Olustur$/.test(k))] ?? Object.values(m).find((f) => typeof f === 'function'))(sec);
}
const gorunur = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
const aglar = (m) => { const s = []; m.grup.updateMatrixWorld(true); m.grup.traverse((o) => { if (o.isMesh && gorunur(o) && !o.isSkinnedMesh && o.geometry.attributes.position?.count) s.push(o); }); return s; };
const malz = (o) => (Array.isArray(o.material) ? o.material[0] : o.material), camMi = (o) => malz(o).transparent && (malz(o).opacity < 0.95 || /cam/i.test(o.name)), tekerMi = (o, m) => /teker|jant|lastik/i.test(o.name) || (m.tekerler ?? []).some((t) => { for (let p = o; p; p = p.parent) if (p === t) return true; return false; });
const say = (m) => { let c = 0, t = 0; for (const o of aglar(m)) { const g = o.geometry, d = g.drawRange, n = Math.min(g.index ? g.index.count : g.attributes.position.count, d.count) / 3 * (o.isInstancedMesh ? o.count : 1); if (n) { c += Array.isArray(o.material) ? g.groups.length : 1; t += n; } } return [c, Math.round(t)]; };
// bir ağın dünya üçgenleri: f(a, b, c köşeleri (Float64 dizide), t)
function ucgenler(o, f) {
  const g = o.geometry, P = g.attributes.position, ix = g.index, n = Math.min(ix ? ix.count : P.count, g.drawRange.count) / 3, M = [], v = new T.Vector3();
  if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const q = new T.Matrix4(); o.getMatrixAt(i, q); M.push(q.premultiply(o.matrixWorld)); } else M.push(o.matrixWorld);
  for (const m of M) { const W = new Float64Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); W[i * 3] = v.x; W[i * 3 + 1] = v.y; W[i * 3 + 2] = v.z; } for (let t = 0; t < n; t++) f(W, ix ? ix.getX(t * 3) : t * 3, ix ? ix.getX(t * 3 + 1) : t * 3 + 1, ix ? ix.getX(t * 3 + 2) : t * 3 + 2, m); }
}

// ---- sözleşme ----
const SAYI = (v) => Number.isFinite(v), F = (v) => typeof v === 'function', NOK = (v) => Array.isArray(v) && v.length >= 2 && v.every((p) => SAYI(p.x) && SAYI(p.y) && SAYI(p.z));
const ALAN = { grup: (v) => v?.isObject3D, tekerler: Array.isArray, onlar: (v) => Array.isArray(v) && v.length === 2, tekerNoktalari: (v) => v?.length === 4 && v.every((p) => SAYI(p[0]) && SAYI(p[1])) && v[0][0] > 0 && v[1][0] < 0 && v[0][1] > v[2][1], tekerYaricap: SAYI, tekerOfsetAyarla: F, direksiyon: (v) => v?.isObject3D, ibreler: (v) => F(v?.hiz) && F(v?.devir) && F(v?.vites), kabinGoz: F, icGorunum: F, kollariGuncelle: F, aynalar: (v) => !!v, farNoktalari: NOK, stopNoktalari: NOK, surusAyar: (v) => ['maxHiz', 'ivme', 'fren', 'donus', 'agirlik', 'tekerYaricap', 'aks'].every((k) => SAYI(v?.[k])), renkAyarla: F, plakaAyarla: F, lambalar: F, farlar: F };
const SADE = ['grup', 'renkAyarla', 'plakaAyarla', 'lambalar', 'farlar'];
function sozlesme(m, kip) {
  const eksik = [], ad = kip === 'sade' ? SADE : Object.keys(ALAN); for (const k of ad) if (!ALAN[k](m[k])) eksik.push(`${k} (${m[k] === undefined ? 'yok' : typeof m[k]})`); yaz(!eksik.length, 'sözleşme alanları', eksik.length ? 'EKSİK: ' + eksik.join(', ') : `${ad.length} alan`);
  const cagri = [['renkAyarla', '#7a2f1c'], ['plakaAyarla', '04 AGR 404'], ['lambalar', { far: 1, uzun: 1, stop: true, geri: true, sinyal: 1, sinyalYanik: true, ic: true, gece: 1 }], ['lambalar', {}], ['farlar', true], ['farlar', false], ...(kip === 'sade' ? [] : [['tekerOfsetAyarla', [0.05, -0.05, 0.05, -0.05]], ['tekerOfsetAyarla', [0, 0, 0, 0]], ['kollariGuncelle'], ['icGorunum', true], ['icGorunum', false]])], kotu = [];
  for (const [k, a] of cagri) if (F(m[k])) { try { m[k](a); } catch (e) { kotu.push(`${k}: ${e.message}`); } } if (m.ibreler) for (const [k, a] of [['hiz', 60], ['devir', 1800], ['vites', 3], ['vites', 'R'], ['vites', 'N'], ['hiz', 0]]) { try { m.ibreler[k]?.(a); } catch (e) { kotu.push(`ibreler.${k}(${a}): ${e.message}`); } }
  yaz(!kotu.length, 'işlevler hatasız çağrılıyor', kotu.join(' | '));
  if (kip !== 'sade' && m.surusAyar && m.tekerNoktalari) { const a = m.surusAyar, d = m.tekerNoktalari[0][1] - m.tekerNoktalari[2][1]; yaz(Math.abs(d - a.aks) < 0.03 && Math.abs(a.tekerYaricap - m.tekerYaricap) < 0.006, 'surusAyar ölçüleri modelle aynı', `aks ${a.aks} / ${f3(d)}, teker ${a.tekerYaricap} / ${m.tekerYaricap}, orta z ${f2((m.tekerNoktalari[0][1] + m.tekerNoktalari[2][1]) / 2)}, burun ${a.burun ?? 'yok'}, yariEn ${a.yariEn ?? 'yok'}`); }
}

// ---- ölçü, bozuk üçgen, ters yüz ----
function olcu(m) {
  const tk = new T.Box3(), kt = new T.Box3(), v = new T.Vector3(), satir = []; let nan = 0, dej = 0, top = 0, ters = 0;
  for (const o of aglar(m)) {
    const N = o.geometry.attributes.normal, tk_ = tekerMi(o, m), iki = malz(o).side === T.DoubleSide, NM = new T.Matrix3(); let n = 0, d = 0, t_ = 0, x = 0, kotuN = 0;
    if (N) for (let i = 0; i < N.count; i++) { const L = Math.hypot(N.getX(i), N.getY(i), N.getZ(i)); if (!(L > 0.5 && L < 1.6)) kotuN++; }
    ucgenler(o, (W, a, b, c, M) => {
      n++; const ax = W[a * 3], ay = W[a * 3 + 1], az = W[a * 3 + 2], bx = W[b * 3], by = W[b * 3 + 1], bz = W[b * 3 + 2], cx = W[c * 3], cy = W[c * 3 + 1], cz = W[c * 3 + 2]; if (!Number.isFinite(ax + ay + az + bx + by + bz + cx + cy + cz)) { x++; return; }
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, al = Math.hypot(nx, ny, nz) / 2, K = tk_ ? tk : kt; K.expandByPoint(v.set(ax, ay, az)); K.expandByPoint(v.set(bx, by, bz)); K.expandByPoint(v.set(cx, cy, cz)); if (al < 1e-9) { d++; return; }
      if (N && !iki) { NM.getNormalMatrix(M); v.set(N.getX(a) + N.getX(b) + N.getX(c), N.getY(a) + N.getY(b) + N.getY(c), N.getZ(a) + N.getZ(b) + N.getZ(c)).applyMatrix3(NM); if (v.x * nx + v.y * ny + v.z * nz < 0) t_++; }
    });
    nan += x; dej += d; top += n; ters += t_; if (x || t_ > n * 0.01 || d > n * 0.05 || kotuN) satir.push(`${o.name || '(adsız)'}: ${n} üçgen, NaN ${x}, alansız ${d}, ters ${t_}${kotuN ? `, bozuk normal ${kotuN}` : ''}`);
  }
  return { kt, tk, hep: kt.clone().union(tk), nan, dej, top, ters, satir };
}

// ---- yüzeyi noktalarla örnekle ----
function ornekle(m, adim, f, sec = () => true) { let no = 0; for (const o of aglar(m)) { if (!sec(o)) continue; ucgenler(o, (W, a, b, c) => { const A = a * 3, B = b * 3, C = c * 3, l1 = Math.hypot(W[B] - W[A], W[B + 1] - W[A + 1], W[B + 2] - W[A + 2]), l2 = Math.hypot(W[C] - W[A], W[C + 1] - W[A + 1], W[C + 2] - W[A + 2]), l3 = Math.hypot(W[C] - W[B], W[C + 1] - W[B + 1], W[C + 2] - W[B + 2]), n = Math.max(1, Math.min(1500, Math.ceil(Math.max(l1, l2, l3) / adim))); for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const p = i / n, q = j / n, r = 1 - p - q; f(W[A] * r + W[B] * p + W[C] * q, W[A + 1] * r + W[B + 1] * p + W[C + 1] * q, W[A + 2] * r + W[B + 2] * p + W[C + 2] * q, no, o); } no++; }); } return no; }

// ---- havada duran parça: köşesi ortak üçgenler bir ada; adalar 2 cm'lik ızgarada komşuysa birbirine değiyor sayılır ----
function adalar(m, kt) {
  const H = 0.02, X = Math.ceil((kt.max.x - kt.min.x) / H) + 3, Y = Math.ceil((kt.max.y - kt.min.y) / H) + 3, Z = Math.ceil((kt.max.z - kt.min.z) / H) + 3, G = new Int32Array(X * Y * Z), sec = (o) => !tekerMi(o, m);
  let ust = new Int32Array(1 << 18), adet = 0; const bul = (i) => { while (ust[i] !== i) { ust[i] = ust[ust[i]]; i = ust[i]; } return i; }, bag = (a, b) => { a = bul(a); b = bul(b); if (a !== b) ust[Math.max(a, b)] = Math.min(a, b); };
  const bilgi = [null], kose = new Map(); // üçgen → ada (köşe ortaklığı, ağ içinde)
  for (const o of aglar(m)) { if (!sec(o)) continue; kose.clear(); ucgenler(o, (W, a, b, c) => { const i = ++adet; if (i >= ust.length) { const y = new Int32Array(ust.length * 2); y.set(ust); ust = y; } ust[i] = i; bilgi.push([o.name || '(adsız)', (W[a * 3] + W[b * 3] + W[c * 3]) / 3, (W[a * 3 + 1] + W[b * 3 + 1] + W[c * 3 + 1]) / 3, (W[a * 3 + 2] + W[b * 3 + 2] + W[c * 3 + 2]) / 3]); for (const k of [a, b, c]) { const h = `${Math.round(W[k * 3] * 2000)},${Math.round(W[k * 3 + 1] * 2000)},${Math.round(W[k * 3 + 2] * 2000)}`, e = kose.get(h); if (e) bag(e, i); else kose.set(h, i); } }); } kose.clear();
  const ix = (x, y, z) => (Math.floor((x - kt.min.x) / H) + 1) + X * ((Math.floor((y - kt.min.y) / H) + 1) + Y * (Math.floor((z - kt.min.z) / H) + 1)), dolu = [];
  ornekle(m, H * 0.8, (x, y, z, no) => { const k = ix(x, y, z), e = G[k]; if (e) bag(e, no + 1); else { G[k] = no + 1; dolu.push(k); } }, sec);
  for (const k of dolu) for (const d of [1, X, X * Y]) { const e = G[k + d]; if (e) bag(G[k], e); }
  const top = new Map(), v = new T.Vector3(); for (let i = 1; i <= adet; i++) { const r = bul(i), [o, x, y, z] = bilgi[i]; let q = top.get(r); if (!q) top.set(r, (q = { n: 0, kutu: new T.Box3(), o: new Set() })); q.n++; q.kutu.expandByPoint(v.set(x, y, z)); q.o.add(o); }
  // asıl gövde: en çok hücre kaplayan; öbürlerinin ona uzaklığı ızgarada aranır
  const hucre = new Map(); for (const k of dolu) { const r = bul(G[k]); let l = hucre.get(r); if (!l) hucre.set(r, (l = [])); l.push(k); } const ana = [...hucre].sort((a, b) => b[1].length - a[1].length)[0]?.[0], kop = [], N = 14;
  for (const [r, q] of top) { if (r === ana) continue; let uz = 99; const orn = hucre.get(r) ?? [], ad = Math.max(1, Math.floor(orn.length / 60)); for (let i = 0; i < orn.length; i += ad) { const k = orn[i], z0 = Math.floor(k / (X * Y)), y0 = Math.floor((k - z0 * X * Y) / X), x0 = k % X; for (let dz = -N; dz <= N; dz++) for (let dy = -N; dy <= N; dy++) for (let dx = -N; dx <= N; dx++) { const u = Math.hypot(dx, dy, dz) * H; if (u >= uz) continue; const x = x0 + dx, y = y0 + dy, z = z0 + dz; if (x < 0 || y < 0 || z < 0 || x >= X || y >= Y || z >= Z) continue; const e = G[x + X * (y + Y * z)]; if (e && bul(e) === ana) uz = u; } } kop.push({ ...q, uz, c: q.kutu.getCenter(new T.Vector3()), b: q.kutu.getSize(new T.Vector3()) }); }
  return kop.sort((a, b) => b.n - a.n);
}

// ---- teker boşluğu: ön teker ±35° dönerken ve yay 6 cm sıkışınca lastiğin sırtı gövdenin içinden geçiyor mu (göbek ve aks sayılmaz) ----
function tekerBosluk(m) {
  const n = m.tekerNoktalari, R = m.tekerYaricap; if (!n || !R) return null; const kt = new T.Box3(), v = new T.Vector3(); let en = 0.14; // lastiğin yarı eni ve merkezinin x'i
  for (const o of aglar(m)) if (tekerMi(o, m)) ucgenler(o, (W, a, b, c) => { for (const k of [a, b, c]) if (W[k * 3] > 0 && W[k * 3 + 2] > 0) kt.expandByPoint(v.set(W[k * 3], W[k * 3 + 1], W[k * 3 + 2])); }); if (!kt.isEmpty()) en = (kt.max.x - kt.min.x) / 2;
  const mx = kt.isEmpty() ? n[0][0] : (kt.max.x + kt.min.x) / 2, on = [], ark = [], aciS = []; let onD = 0, arkaD = 0; for (let a = -35; a <= 35; a += 7) aciS.push([Math.cos(a / 57.3), Math.sin(a / 57.3)]);
  ornekle(m, 0.025, (x, y, z, no, o) => { if (y > 2 * R + 0.1) return; for (const s of [1, -1]) { const dx = x - s * mx, dz = z - n[0][1], dy = y - R - 0.06; if (Math.hypot(dx, dz) < 1) for (const [c, q] of aciS) { const lx = dx * c - dz * q, lz = dx * q + dz * c, rr = Math.hypot(dy, lz), g = Math.min(R - rr, en - Math.abs(lx)); if (g > 0.012 && rr > 0.7 * R) { onD++; on.push([g, x, y, z, o.name]); break; } } const ax = x - s * Math.abs(n[2][0]), az = z - n[2][1], r = Math.hypot(dy, az), g = Math.min(R - r, en - Math.abs(ax)); if (g > 0.012 && r > 0.7 * R) { arkaD++; ark.push([g, x, y, z, o.name]); } } }, (o) => !tekerMi(o, m) && !camMi(o));
  return { onD, arkaD, on: on.sort((a, b) => b[0] - a[0]).slice(0, 3), ark: ark.sort((a, b) => b[0] - a[0]).slice(0, 3), en };
}

// ---- sürücü: göz, simit, elin yetişmesi (glb-surucu.js'teki sayılarla) ----
const iskelet = (() => { // oyuncunun kol boyu ve omuz genişliği: ana-erkek.glb kemiklerinden
  try { const b = fs.readFileSync(path.join(KOK, 'ornek/modeller/karakter/ana-erkek.glb')), g = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8')), v = {}; const git = (i, P) => { const n = g.nodes[i], M = n.matrix ? new T.Matrix4().fromArray(n.matrix) : new T.Matrix4().compose(new T.Vector3(...(n.translation ?? [0, 0, 0])), new T.Quaternion(...(n.rotation ?? [0, 0, 0, 1])), new T.Vector3(...(n.scale ?? [1, 1, 1]))); M.premultiply(P); v[n.name] = new T.Vector3().setFromMatrixPosition(M); for (const c of n.children ?? []) git(c, M); }; for (const i of g.scenes[g.scene ?? 0].nodes) git(i, new T.Matrix4());
    return { kol: v.upperarm_l.distanceTo(v.lowerarm_l) + v.lowerarm_l.distanceTo(v.hand_l), omuz: Math.abs(v.upperarm_l.x - v.upperarm_r.x) / 2 }; } catch (e) { console.log('  not   iskelet okunamadı:', e.message); return { kol: 0.52, omuz: 0.17 }; }
})();
const KOL_UZAT = 0.17, OMUZ = [-0.29, -0.05], BILEK = [0.075, -0.03, 0.075];
function surucu(m) {
  if (!m.direksiyon || !m.kabinGoz) return null; m.icGorunum?.(true); const d = m.direksiyon, q = d.rotation.z; d.rotation.z = 0; m.grup.updateMatrixWorld(true); const g = m.kabinGoz(new T.Vector3());
  const M = d.matrixWorld.clone(), c = new T.Vector3().setFromMatrixPosition(M), v = new T.Vector3(), ters = M.clone().invert(); let R = 0; d.traverse((o) => { if (o.isMesh) ucgenler(o, (W, a, b, e) => { for (const k of [a, b, e]) { v.set(W[k * 3], W[k * 3 + 1], W[k * 3 + 2]).applyMatrix4(ters); if (Math.abs(v.z) < 0.06) R = Math.max(R, Math.hypot(v.x, v.y)); } }); });
  const zz = new T.Vector3().setFromMatrixColumn(M, 2).normalize(), xx = new T.Vector3().setFromMatrixColumn(M, 0).normalize(), Re = Math.max(0.1, R - 0.0185), sinir = iskelet.kol * 0.965 + KOL_UZAT, kol = [];
  for (const s of [1, -1]) { const h = new T.Vector3((xx.x < 0 ? -s : s) * (Re + BILEK[0]), BILEK[1], BILEK[2]).applyMatrix4(M), o = new T.Vector3(g.x + s * iskelet.omuz, g.y + OMUZ[0], g.z + OMUZ[1]); kol.push(h.distanceTo(o)); }
  d.rotation.z = q; let kapan = 99, ad = ''; for (const o of aglar(m)) if (!camMi(o)) { let k = 99; ucgenler(o, (W, a, b, e) => { for (const i of [a, b, e]) k = Math.min(k, Math.hypot(W[i * 3] - g.x, W[i * 3 + 1] - g.y, W[i * 3 + 2] - g.z)); }); if (k < kapan) { kapan = k; ad = o.name; } }
  return { goz: g, dx: c.x - g.x, dy: c.y - g.y, dz: c.z - g.z, R: Re, egim: Math.asin(Math.min(1, Math.max(-1, zz.y))) * 57.3, yon: zz.z < 0 && xx.x < 0, kol, sinir, kapan, ad };
}

// ---- kabinden görüş: göz kamerasında (66°, hafif aşağı) saydam olmayan yüzeyin kapladığı yer ----
function gorus(m, { W = 344, H = 200, fov = 66, egim = 0.155 } = {}) {
  m.icGorunum?.(true); m.grup.updateMatrixWorld(true); const g = m.kabinGoz(new T.Vector3()), kam = new T.PerspectiveCamera(fov, W / H, 0.05, 100); kam.position.copy(g); kam.quaternion.setFromEuler(new T.Euler(egim, 0, 0, 'YXZ')); kam.rotateY(Math.PI); kam.updateProjectionMatrix(); kam.updateMatrixWorld(true);
  const E = new T.Matrix4().multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse).elements, D = new Float32Array(W * H).fill(1e9), O = new Uint8Array(W * H), adl = [''];
  for (const o of aglar(m)) { if (camMi(o)) continue; adl.push(o.name || '(adsız)'); const no = adl.length - 1, iki = malz(o).side === T.DoubleSide;
    ucgenler(o, (V, a, b, c) => { const P = [a, b, c].map((k) => { const x = V[k * 3], y = V[k * 3 + 1], z = V[k * 3 + 2]; return [E[0] * x + E[4] * y + E[8] * z + E[12], E[1] * x + E[5] * y + E[9] * z + E[13], E[3] * x + E[7] * y + E[11] * z + E[15]]; }), K = []; for (let i = 0; i < 3; i++) { const p = P[i], q = P[(i + 1) % 3]; if (p[2] >= 0.04) K.push(p); if ((p[2] >= 0.04) !== (q[2] >= 0.04)) { const t = (0.04 - p[2]) / (q[2] - p[2]); K.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, 0.04]); } }
      for (let k = 1; k + 1 < K.length; k++) { const q = [K[0], K[k], K[k + 1]], X = q.map((p) => (p[0] / p[2] * 0.5 + 0.5) * W), Y = q.map((p) => (0.5 - p[1] / p[2] * 0.5) * H), al = (X[1] - X[0]) * (Y[2] - Y[0]) - (X[2] - X[0]) * (Y[1] - Y[0]); if (Math.abs(al) < 1e-9 || (al > 0 && !iki)) continue; const x0 = Math.max(0, Math.floor(Math.min(...X))), x1 = Math.min(W - 1, Math.ceil(Math.max(...X))), y0 = Math.max(0, Math.floor(Math.min(...Y))), y1 = Math.min(H - 1, Math.ceil(Math.max(...Y)));
        for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) { const s = ((X[1] - i - 0.5) * (Y[2] - j - 0.5) - (X[2] - i - 0.5) * (Y[1] - j - 0.5)) / al, t = ((X[2] - i - 0.5) * (Y[0] - j - 0.5) - (X[0] - i - 0.5) * (Y[2] - j - 0.5)) / al, r = 1 - s - t; if (s < 0 || t < 0 || r < 0) continue; const w = 1 / (s / q[0][2] + t / q[1][2] + r / q[2][2]), e = j * W + i; if (w < D[e]) { D[e] = w; O[e] = no; } } } }); }
  const v = new T.Vector3(); let alt = 0, kap = 0, yakin = 1e9, onde = 1e9, ust = 0, ustK = 0; const boya = new Map();
  for (let i = 0; i < W; i++) for (let j = 0; j < H; j++) { v.set((i + 0.5) / W * 2 - 1, 1 - (j + 0.5) / H * 2, 0.5).unproject(kam).sub(g).normalize(); const o = O[j * W + i], sap = Math.atan2(v.x, v.z) * 57.3; if (/boya|turizm_govde/.test(adl[o])) boya.set(adl[o], (boya.get(adl[o]) ?? 0) + 1); if (v.y >= 0) { ust++; if (o) ustK++; continue; } alt++; if (o) kap++; else { const u = g.y / -v.y * Math.hypot(v.x, v.z); yakin = Math.min(yakin, u); if (Math.abs(sap) < 2) onde = Math.min(onde, u); } }
  return { boyaP: [...boya.values()].reduce((a, b) => a + b, 0) / W / H, kapali: kap / alt, ustK: ustK / ust, yakin, onde, boya: [...boya].filter(([, n]) => n > 12).map(([a, n]) => `${a} ${(n / W / H * 100).toFixed(1)}%`).join(', ') };
}

// ---- titreyen yüzey: aynı yöne bakan, aralarında 0,5 mm'den az olan ve üst üste binen iki ayrı parça ----
function titrer(m) {
  const H = 0.04, kova = new Map(), U = []; for (const o of aglar(m)) { if (tekerMi(o, m) || camMi(o)) continue; const C = o.geometry.attributes.color; ucgenler(o, (W, a, b, c) => { const p = [a, b, c].map((k) => new T.Vector3(W[k * 3], W[k * 3 + 1], W[k * 3 + 2])), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])), al = n.length() / 2; if (al < 2e-5) return; n.normalize(); U.push({ p, n, d: n.dot(p[0]), al, o: o.name, r: C ? [C.getX(a), C.getY(a), C.getZ(a)] : null }); }); }
  U.forEach((u, i) => { const l = Math.max(u.p[0].distanceTo(u.p[1]), u.p[0].distanceTo(u.p[2]), u.p[1].distanceTo(u.p[2])), n = Math.max(1, Math.min(260, Math.ceil(l / H * 1.3))), gor = new Set(); for (let a = 0; a <= n; a++) for (let b = 0; b <= n - a; b++) { const s = a / n, t = b / n, r = 1 - s - t, k = `${Math.floor((u.p[0].x * r + u.p[1].x * s + u.p[2].x * t) / H)},${Math.floor((u.p[0].y * r + u.p[1].y * s + u.p[2].y * t) / H)},${Math.floor((u.p[0].z * r + u.p[1].z * s + u.p[2].z * t) / H)}`; if (gor.has(k)) continue; gor.add(k); let e = kova.get(k); if (!e) kova.set(k, (e = [])); e.push(i); } });
  const son = new Map(), bak = new Set(), ic = (q, u) => { const [a, b, c] = u.p, x = (s, e) => u.n.dot(e.clone().sub(s).cross(q.clone().sub(s))); return x(a, b) > 1e-7 && x(b, c) > 1e-7 && x(c, a) > 1e-7; };
  for (const e of kova.values()) for (let i = 0; i < e.length; i++) for (let j = i + 1; j < e.length; j++) { const u = U[e[i]], w = U[e[j]]; if (u.n.dot(w.n) < 0.9998) continue; const kucuk = u.al < w.al ? u : w, b = kucuk === u ? w : u, c = kucuk.p[0].clone().add(kucuk.p[1]).add(kucuk.p[2]).divideScalar(3), h = Math.abs(b.n.dot(c) - b.d); if (h > 0.0005) continue; const k = e[i] * 1e6 + e[j]; if (bak.has(k)) continue; bak.add(k); if (!ic(c, b)) continue; if (u.r && w.r && Math.hypot(u.r[0] - w.r[0], u.r[1] - w.r[1], u.r[2] - w.r[2]) < 0.02 && u.o === w.o) continue; const ad = `${kucuk.o}/${b.o} @${c.toArray().map((q) => (Math.round(q * 5) / 5).toFixed(1)).join(',')}`, s = son.get(ad) ?? { n: 0, al: 0, h: 0 }; s.n++; s.al += kucuk.al; s.h = Math.max(s.h, h); son.set(ad, s); }
  return [...son].sort((a, b) => b[1].al - a[1].al);
}

// ---- kamyon yükü, otobüs kapısı ----
async function yuk(m, kip) {
  if (!F(m.yukKoy)) return yaz(false, 'yük işlevleri', 'yukKoy yok'); const { KAMYON_KASA: K } = await import(new URL('../ornek/arac-kamyon-yuk.js', import.meta.url).href), once = say(m), on = new Set(aglar(m)); let bos = null; try { bos = m.yukDurum(); } catch (e) { return yaz(false, 'yukDurum()', e.message); } yaz(bos === null, 'boş kasada yukDurum null', JSON.stringify(bos));
  for (const n of [1, 12, 60, 500]) { let k, d; try { k = m.yukKoy({ tur: 'saman', adet: n }); d = m.yukDurum(); } catch (e) { yaz(false, `yukKoy saman ${n}`, e.message); continue; } const s = say(m), kt = new T.Box3(); for (const o of aglar(m)) if (!on.has(o)) { const v = new T.Vector3(); ucgenler(o, (W, a, b, c) => { for (const k of [a, b, c]) kt.expandByPoint(v.set(W[k * 3], W[k * 3 + 1], W[k * 3 + 2])); }); } const dis = kt.isEmpty() ? 'görünmüyor' : [kt.min.x < -K.x - 0.16 && `sağa ${f2(-K.x - kt.min.x)}`, kt.max.x > K.x + 0.16 && `sola ${f2(kt.max.x - K.x)}`, kt.min.z < K.z0 - 0.05 && `arkaya ${f2(K.z0 - kt.min.z)}`, kt.max.z > K.z1 + 0.05 && `öne ${f2(kt.max.z - K.z1)}`, kt.min.y < K.y - 0.35 && `tabana ${f2(K.y - kt.min.y)}`].filter(Boolean).join(', ');
    yaz(k === d?.adet && k <= n && k > 0 && d.kapasite >= k && !dis && s[0] <= 14 && s[1] <= (kip === 'mobil' ? 40000 : 150000), `yukKoy saman ${n}`, `kondu ${k}, durum ${JSON.stringify(d)}, ${s[0]} çizim ${s[1]} üçgen, tepe ${f2(kt.max.y)}${dis ? ', TAŞIYOR: ' + dis : ''}`); }
  try { m.yukBosalt(); const s = say(m); yaz(m.yukDurum() === null && s[0] === once[0] && s[1] === once[1], 'yukBosalt', `${s[0]} çizim ${s[1]} üçgen`); const y = m.yukKoy({ tur: 'yokboyleyuk', adet: 3 }); not('bilinmeyen yük türü', String(y)); m.yukBosalt(); } catch (e) { yaz(false, 'yukBosalt', e.message); }
}
function otobusIs(m) {
  const ek = ['kapi', 'kapiAc', 'bagajAc', 'koltuklar', 'yolcuAyarla', 'hatAyarla', 'R'].filter((k) => m[k] === undefined); yaz(!ek.length, 'eski otobüs sözleşmesi', ek.length ? 'EKSİK: ' + ek.join(', ') : `kapı ${JSON.stringify(m.kapi)}, ${m.koltuklar.length} koltuk`);
  const dene = (ad, f) => { try { yaz(true, ad, f() ?? ''); } catch (e) { yaz(false, ad, e.message); } }, konum = () => { let k = 0; m.grup.updateMatrixWorld(true); for (const o of aglar(m)) { const E = o.matrixWorld.elements, P = o.geometry.attributes.position.array; k += E[12] + 2 * E[13] + 3 * E[14]; for (let i = 0; i < P.length; i++) k += P[i] * (1 + (i % 3)); } return k; };
  if (F(m.kapiAc)) dene('kapiAc 0 → 1 → 0', () => { m.kapiAc(0); const a = konum(); m.kapiAc(0.5); m.kapiAc(1); const b = konum(); m.kapiAc(0); const c = konum(); if (Math.abs(a - b) > 1e-3 && Math.abs(a - c) < 1e-2) return 'açılıyor, geri kapanıyor'; throw new Error(`hareket ${f3(b - a)}, dönüş farkı ${f3(c - a)}`); });
  if (F(m.bagajAc)) dene('bagajAc', () => { m.bagajAc(1); m.bagajAc(0); });
  if (F(m.yolcuAyarla)) dene('yolcuAyarla 0, 10, 45, 99, 0', () => { const s = []; for (const n of [0, 10, 45, 99, 0]) { const r = m.yolcuAyarla(n); s.push(`${n}→${r ?? '?'} (${say(m).join('/')})`); } return s.join('  '); });
  if (F(m.hatAyarla)) dene('hatAyarla', () => { m.hatAyarla('Ağrı – Doğubayazıt'); m.hatAyarla(''); });
  if (Array.isArray(m.koltuklar)) { const c = new Set(m.koltuklar.map((k) => `${f2(k.x)},${f2(k.z)}`)); yaz(m.koltuklar.length === 45 && c.size === 45, '45 ayrı koltuk', `${m.koltuklar.length} koltuk, ${c.size} ayrı yer, z ${f2(Math.min(...m.koltuklar.map((k) => k.z)))}…${f2(Math.max(...m.koltuklar.map((k) => k.z)))}`); }
}

// ---- akış ----
const satirlar = []; function tablo(liste) {
  console.log('\nSürücü yeri ve görüş (m, derece). simit: göze göre sol/yukarı/ileri; el payı = yetişme sınırı − omuz-bilek uzaklığı (eksi: gövde öne kayar, omuz görünür)'); console.log(`iskelet: kol ${f3(iskelet.kol)}, omuz yarı eni ${f3(iskelet.omuz)}; sınır = kol·0,965 + ${KOL_UZAT}`);
  console.log(['araç'.padEnd(20), 'göz x/y/z'.padEnd(18), 'simit'.padEnd(20), 'R   ', ' eğim', 'el payı', ' en yakın yüzey'.padEnd(24), 'alt kapalı', 'üst kapalı', 'yol en yakın', 'düz ileride'].join(' ')); for (const [ad, s, g] of liste) console.log([ad.padEnd(20), [s.goz.x, s.goz.y, s.goz.z].map(f2).join('/').padEnd(18), [s.dx, s.dy, s.dz].map(f2).join('/').padEnd(20), f2(s.R), (s.egim.toFixed(0) + '°').padStart(5), f2(s.sinir - Math.max(...s.kol)).padStart(7), ` ${f2(s.kapan)} ${s.ad}`.padEnd(24), ((g.kapali * 100).toFixed(0) + '%').padStart(10), ((g.ustK * 100).toFixed(0) + '%').padStart(10), (g.yakin.toFixed(1) + ' m').padStart(12), (g.onde.toFixed(1) + ' m').padStart(11)].join(' ') + (g.boya ? '  kabinde boyalı gövde: ' + g.boya : '') + (s.yon ? '' : '  SİMİT EKSENİ TERS'));
}
if (bay('--kiyas')) { const l = []; for (const a of [...adlar, 'tur:pikap', 'tur:kamyonet', 'tur:minibus', 'tur:makam']) { try { const m = await kur(a), s = surucu(m); if (!s) { console.log(a, 'sürücü yeri yok'); continue; } l.push([a, s, gorus(m)]); } catch (e) { console.log(a, 'kurulamadı:', e.message); } } tablo(l); process.exit(0); }
if (!adlar.length) { console.error('kullanım: node araclar/agir-arac-dene.mjs <tur:ad | dosya> …'); process.exit(2); }
for (const ad of adlar) for (const kip of kipler) {
  console.log(`== ${ad} ${kip}`); let m; try { m = await kur(ad, kip); } catch (e) { yaz(false, 'kurulum', `${e.message} ${(e.stack ?? '').split('\n').find((s) => /ornek/.test(s))?.trim() ?? ''}`); continue; } if (!m) { not('kurulum', 'null döndü (sade sürüm eski modele bırakıldı)'); continue; }
  const [c, t] = say(m), [cs, us] = BUTCE[kip]; yaz(c <= cs && t <= us, 'bütçe', `${c} çizim / ${cs}, ${t} üçgen / ${us}   [${aglar(m).map((o) => `${o.name || o.type} ${Math.round((o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1))}`).join(', ')}]`);
  if (kip !== 'sade') { m.icGorunum?.(true); const k = say(m); yaz(k[0] <= cs && k[1] <= us, 'bütçe, kabin görünümü', `${k[0]} çizim, ${k[1]} üçgen`); m.icGorunum?.(false); }
  sozlesme(m, kip);
  const o = olcu(m), b = o.hep.getSize(new T.Vector3()); yaz(!o.nan && o.dej < o.top * 0.02, 'NaN ve alansız üçgen', `NaN ${o.nan}, alansız ${o.dej} / ${o.top}`); yaz(o.ters <= o.top * 0.01, 'normaller üçgen yönüyle uyumlu', `ters ${o.ters} (${(o.ters / o.top * 100).toFixed(2)}%)`); for (const s of o.satir) console.log('          ', s);
  not('ölçü', `boy ${f2(b.z)} (z ${f2(o.hep.min.z)}…${f2(o.hep.max.z)}), en ${f2(b.x)} (x ${f2(o.hep.min.x)}…${f2(o.hep.max.x)}), yükseklik ${f2(o.hep.max.y)}`); if (o.tk.isEmpty()) not('teker', 'ağ adından bulunamadı'); else yaz(Math.abs(o.tk.min.y) <= (kip === "masaustu" ? 0.005 : 0.012), "lastik altı y = 0 (±5 mm, mobil 12)", `${(o.tk.min.y * 1000).toFixed(1)} mm; gövdenin altı ${f2(o.kt.min.y)}`);
  if (kip !== 'sade') {
    const T0 = Date.now(), kop = adalar(m, o.hep), k3 = kop.filter((q) => q.uz > 0.03), goster = bay('--ada') ? k3 : k3.slice(0, 14); yaz(!k3.length, 'havada duran parça', `${kop.length} kopuk grup, ${k3.length} tanesi gövdeden 3 cm'den uzak (${Date.now() - T0} ms)`); for (const q of goster) console.log(`           ${String(q.n).padStart(5)} üçgen ${yer(q.c)} boyut ${f2(q.b.x)}×${f2(q.b.y)}×${f2(q.b.z)} uzaklık ${q.uz > 90 ? '>0.28' : f2(q.uz)}  ${[...q.o].join('+')}`);
    const tb = tekerBosluk(m); if (tb) { const s = (l) => l.map((q) => `${(q[0] * 100).toFixed(1)} cm @(${f2(q[1])}, ${f2(q[2])}, ${f2(q[3])}) ${q[4]}`).join(' | '); yaz(!tb.on.length || tb.on[0][0] < 0.125, 'ön teker ±35° dönerken boş', `${tb.onD} nokta içeride ${s(tb.on)}`); yaz(!tb.ark.length || tb.ark[0][0] < 0.125, 'arka teker 6 cm sıkışınca boş', `${tb.arkaD} nokta içeride ${s(tb.ark)}`); }
    try { const s = surucu(m); if (s) { const g = gorus(m), pay = s.sinir - Math.max(...s.kol); satirlar.push([`${ad} ${kip}`, s, g]); yaz(s.yon && pay > -0.01, 'eller direksiyona yetişiyor', `pay ${f2(pay)} m, simit R ${f2(s.R)}, eğim ${s.egim.toFixed(0)}°`); yaz(s.kapan > 0.2, 'gözün önü boş (20 cm)', `en yakın yüzey ${f2(s.kapan)} m (${s.ad})`); yaz(g.boyaP < 0.003 || !/kamyon$|otobus$/.test(ad), 'kabinde boyalı gövde görünmüyor', g.boya); } m.icGorunum?.(false); } catch (e) { yaz(false, 'sürücü yeri', e.message); }
    if (bay('--titrer')) { const l = titrer(m); yaz(!l.filter(([, s]) => s.al > 0.0004).length, 'titreyen (üst üste) yüzey', `${l.length} yer`); for (const [a, s] of l.slice(0, 14)) console.log(`           ${a} ${s.n} üçgen, ${(s.al * 1e4).toFixed(1)} cm², ara ${(s.h * 1000).toFixed(2)} mm`); }
  }
  if (/kamyon$/.test(ad)) await yuk(m, kip); if (/otobus$/.test(ad) && kip !== 'sade') otobusIs(m);
}
if (satirlar.length) tablo(satirlar); console.log(sorun ? `TOPLAM: ${sorun} sorun` : 'TOPLAM: sorun yok'); process.exit(sorun ? 1 : 0);
