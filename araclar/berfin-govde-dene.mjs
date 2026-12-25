// Berfin'in dışarıdaki gövdesinin denemesi, tarayıcısız (ornek/berfin-govde.js). GLB node'da açılır, hareketler kare kare oynar.
//   node araclar/berfin-govde-dene.mjs [pc|mobil] [ham]     ham: yalnız hareket motoru (duruş ekleri kapalı; önce/sonra)
//   TOHUM=<sayı>: rastgele bakınma, el ve geçiş kayıtları değişir
// Ölçülen: dosyalar, ayak kayması, tabanın zemine uzaklığı, kolun gövdeye girmesi, el sallarken bilek, dönüş hızı, eklem sıçraması, çene açısı,
// yürüyüş sözünün her durumda çözülmesi (varış, dur, birak, yeni yürüyüş, gizli, uzak, model yok, araç, engel).
import fs from 'node:fs'; import { registerHooks } from 'node:module'; import { fileURLToPath } from 'node:url';
const ORNEK = new URL('../ornek/', import.meta.url).href, MOBIL = process.argv.includes('mobil'), HAM = process.argv.includes('ham');
registerHooks({ resolve(s, c, n) { return s === 'three' ? { url: ORNEK + 'lib/three.module.js', shortCircuit: true } : s.startsWith('three/addons/') ? { url: ORNEK + 'lib/jsm/' + s.slice(13), shortCircuit: true } : n(s, c); } });
// ---- sayfa yerine geçen vekiller ----
const vekil = () => new Proxy(function () {}, { get: (h, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil()), apply: () => vekil(), set: () => true, construct: () => vekil() });
const eleman = () => ({ width: 1, height: 1, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, getContext: () => vekil(), addEventListener() {}, removeEventListener() {}, appendChild(c) { return c; }, append() {}, remove() {}, querySelector: () => eleman(), setAttribute() {} });
const resim = () => { const d = {}; return { style: {}, width: 4, height: 4, addEventListener(t, f) { d[t] = f; }, removeEventListener() {}, set src(v) { queueMicrotask(() => d.load?.call(this, {})); } }; };
globalThis.document = { createElement: eleman, createElementNS: resim, addEventListener() {}, getElementById: () => null, documentElement: eleman(), body: eleman(), head: eleman() };
globalThis.self = globalThis.window = globalThis; globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {}; globalThis.requestAnimationFrame ??= () => 0; globalThis.ProgressEvent ??= class {};
Object.defineProperty(globalThis, 'localStorage', { value: { getItem: () => null, setItem() {}, removeItem() {} }, configurable: true }); URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
const uyari = []; console.warn = (...a) => { if (/Berfin|karakter/.test(String(a[0]))) uyari.push(a.join(' ')); };
globalThis.fetch = async (u) => { const b = fs.readFileSync(fileURLToPath((typeof u === 'string' ? u : u.url ?? u.href).split('?')[0])); return { ok: true, status: 200, headers: { get: () => null }, json: async () => JSON.parse(b), text: async () => b.toString(), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
{ let s = +(process.env.TOHUM ?? 7); Math.random = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; }
const T = await import(ORNEK + 'lib/three.module.js'), { govdeKur, OLCEK: S } = await import(ORNEK + 'berfin-govde.js'), { glbVeri } = await import(ORNEK + 'glb-karakter.js'), { aracKaynagiEkle } = await import(ORNEK + 'arac-engel.js'), { canliArabaCoz } = await import(ORNEK + 'canli-engel.js');
const V3 = T.Vector3, der = 180 / Math.PI, DT = 1 / 60, nefes = () => new Promise((r) => setTimeout(r, 0)), yer = (o, v = new V3()) => v.setFromMatrixPosition(o.matrixWorld);
process.on('exit', () => { if (uyari.length) console.log('UYARI', uyari.slice(0, 5)); });
let hata = 0; const bak = (k, m) => { console.log(`${k ? 'tamam' : 'SORUN'} ${m}`); if (!k) hata++; }, bilgi = (m) => console.log('      ' + m);

// ---- 1. dosyalar ----
{
  const oku = (ad) => { const b = fs.readFileSync(new URL(`modeller/karakter/${ad}.glb`, ORNEK)), j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12))), p = j.meshes.flatMap((m) => m.primitives); return { ucgen: p.reduce((t, x) => t + j.accessors[x.indices].count / 3, 0), cizim: p.length, kemik: j.skins[0].joints.map((i) => j.nodes[i].name), sekil: j.meshes.map((m) => m.extras?.targetNames?.join()) }; };
  const J = JSON.parse(fs.readFileSync(new URL('modeller/karakter/berfin.json', ORNEK))), pc = oku('berfin'), mo = oku('berfin-mobil'), apo = oku('apo');
  bak(pc.ucgen === J.ucgen.pc && mo.ucgen === J.ucgen.mobil, `üçgen json ile aynı: ${pc.ucgen} / telefon ${mo.ucgen}`); bak(mo.ucgen <= 30000 && mo.cizim <= 2 && pc.cizim <= 2, `telefon bütçesi: ${mo.ucgen} üçgen, ${mo.cizim} çizim`);
  bak([pc, mo].every((m) => m.kemik.join() === apo.kemik.join() && m.sekil.every((s, i) => s === apo.sekil[i])), `iskelet (${pc.kemik.length} kemik) ve yüz şekilleri Apo ile aynı`);
}

// ---- kurulum ----
let egim = 0, engel = null; const sahne = new T.Scene(), kip = { aktifAd: 'yaya' }, surus = { x: 300, z: 300, yon: 0, hiz: 0 };
const ctx = { sahne, kip, zemin: { ustYuzey: (x, z) => z * egim, engelMi: (x, z) => !!engel?.(x, z) }, d: { surus, dizin: { icinde: () => false } } };
const g = govdeKur(ctx, { mobil: MOBIL }); let oy = { x: 0, y: 0, z: 100 }; const t0 = performance.now(); bak((await g.hazirla()) === true, `model kuruldu (${(performance.now() - t0).toFixed(0)} ms, dosya okuma dâhil)`); await nefes(); await nefes();
const K = g.deneme.k.K, poz = g.deneme.poz, CENE0 = K.cene.quaternion.clone(); if (HAM) { poz.uygula = () => {}; console.log('== duruş ekleri KAPALI'); }
const KOLLAR = ['upperarm', 'lowerarm', 'hand'].flatMap((a) => [`${a}_l`, `${a}_r`]), EKLEM = ['pelvis', 'spine_03', 'neck_01', 'head', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r', 'foot_l', 'foot_r', ...KOLLAR];

// gövde kesiti: 4 cm'lik dilimde elips (gövde, iki uyluk); kol ve el köşelerinden içeri girenin en derini (cm)
const kume = []; g.grup.traverse((o) => { if (!o.isSkinnedMesh || o.name.includes('agiz')) return; const { skinIndex: si, skinWeight: sw } = o.geometry.attributes, L = { o, govde: [], kol: [] }; for (let i = 0; i < si.count; i += MOBIL ? 1 : 2) { let en = 0, b = 0; for (let c = 0; c < 4; c++) if (sw.getComponent(i, c) > en) { en = sw.getComponent(i, c); b = si.getComponent(i, c); } const ad = o.skeleton.bones[b].name; if (en < 0.85) continue; if (/^(pelvis|spine|thigh)/.test(ad)) L.govde.push(i, /^thigh/.test(ad) ? (/_l$/.test(ad) ? 1000 : 2000) : 0); else if (/^(lowerarm|hand|index|middle|ring|pinky|thumb)/.test(ad)) L.kol.push(i); } kume.push(L); });
function girme() {
  const v = new V3(), dil = new Map(), ters = new T.Matrix4().copy(g.grup.matrixWorld).invert(); let en = 0; girme.yer = '';
  for (const { o, govde } of kume) for (let n = 0; n < govde.length; n += 2) { o.getVertexPosition(govde[n], v).applyMatrix4(o.matrixWorld).applyMatrix4(ters); if (v.y < 0.75) continue; const d = Math.round(v.y / 0.04) + govde[n + 1], q = dil.get(d) ?? dil.set(d, [9, -9, 9, -9]).get(d); q[0] = Math.min(q[0], v.x); q[1] = Math.max(q[1], v.x); q[2] = Math.min(q[2], v.z); q[3] = Math.max(q[3], v.z); }
  for (const { o, kol } of kume) for (const i of kol) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).applyMatrix4(ters); for (const k of [0, 1000, 2000]) { const q = dil.get(Math.round(v.y / 0.04) + k); if (!q) continue; const a = (q[1] - q[0]) / 2, b = (q[3] - q[2]) / 2, r = Math.hypot((v.x - (q[0] + q[1]) / 2) / a, (v.z - (q[2] + q[3]) / 2) / b); const d = (1 - r) * Math.min(a, b); if (r < 1 && d > en) { en = d; girme.yer = `${o.skeleton.bones[o.geometry.attributes.skinIndex.getX(i)].name} y ${v.y.toFixed(2)} ön ${v.z.toFixed(2)}`; } } }
  return en * 100 * S;
}
// ağız içi ile dudak: dinlenmede 6 mm'den yakın çiftlerin baş ekseninde birbirine göre kayması (mm). asil: modelin düzeltilmemiş ağırlıklarıyla
const AG = { a: null, g: null }, ASIL = {}; (await glbVeri('berfin', MOBIL)).gltf.scene.traverse((o) => { if (o.isSkinnedMesh) ASIL[o.name] = o; }); g.grup.traverse((o) => { if (o.isSkinnedMesh) AG[o.name.includes('agiz') ? 'a' : 'g'] = o; });
const cift = []; { const A = ASIL[AG.a.name], G = ASIL[AG.g.name], v = new V3(), oku = (o) => Array.from({ length: o.geometry.attributes.position.count }, (_, i) => o.getVertexPosition(i, new V3()).applyMatrix4(o.matrixWorld)), a = oku(A), k = oku(G).map((p, i) => [p, i]).filter(([p]) => p.z > 0.03 && p.y > 1.5 && p.y < 1.62); a.forEach((p, i) => { if (p.z < 0.03) return; let en = 0.006, no = -1; for (const [q, j] of k) { const m = v.subVectors(q, p).length(); if (m < en) { en = m; no = j; } } if (no >= 0) cift.push([i, no, k.find((x) => x[1] === no)[0].clone().sub(p)]); }); }
function agizKayma(asil = false) {
  const { a, g: b } = AG, ga = a.geometry, gb = b.geometry, m = [a.morphTargetInfluences.slice(), b.morphTargetInfluences.slice()], q = K.head.getWorldQuaternion(new T.Quaternion()).invert(), q0 = HEAD0, v = new V3(), w = new V3(); a.morphTargetInfluences.fill(0); b.morphTargetInfluences.fill(0); if (asil) { a.geometry = ASIL[a.name].geometry; b.geometry = ASIL[b.name].geometry; }
  let en = 0; for (const [i, j, r] of cift) { a.getVertexPosition(i, v).applyMatrix4(a.matrixWorld); b.getVertexPosition(j, w).applyMatrix4(b.matrixWorld); w.sub(v).divideScalar(S).applyQuaternion(q).applyQuaternion(q0); en = Math.max(en, w.distanceTo(r)); }
  a.geometry = ga; b.geometry = gb; m[0].forEach((x, i) => { a.morphTargetInfluences[i] = x; }); m[1].forEach((x, i) => { b.morphTargetInfluences[i] = x; }); return en * 1000 * S;
}
const HEAD0 = (() => { let h; (ASIL[AG.g.name].skeleton.bones).forEach((b) => { if (b.name === 'head') h = b; }); return h.getWorldQuaternion(new T.Quaternion()); })();
// saniye boyunca oynat, ölç
function olc(sure, { her, gir = 0, dt = DT } = {}) {
  const o = { hiz: [], taban: [9, -9], sic: 0, sicAd: '', girme: 0, donus: 0, cene: 0, bilek: [], ara: [], uc: [], n: 0 }, A0 = {}, q0 = {}, w0 = {}; let y0 = null, tg = 0;
  for (let i = 0, n = Math.round(sure / dt); i < n; i++) {
    her?.(i * dt); g.guncelle(dt, oy); sahne.updateMatrixWorld(true); const P = g.konum; o.n++;
    if (y0 !== null) o.donus = Math.max(o.donus, Math.abs(Math.atan2(Math.sin(P.yon - y0), Math.cos(P.yon - y0))) / dt); y0 = P.yon; if (!g.grup.visible) continue;
    const say = i > 2; let alt = 9;
    for (const y of ['l', 'r']) { const A = yer(K['foot_' + y]), C = yer(K['ball_' + y]), zA = ctx.zemin.ustYuzey(A.x, A.z), zC = ctx.zemin.ustYuzey(C.x, C.z), e = A0[y], uc = C.y - zC < 0.044 * S + 0.006, to = A.y - zA < 0.152 * S + 0.006; alt = Math.min(alt, C.y - zC - 0.044 * S, A.y - zA - 0.152 * S);
      if (say && e && ((uc && e.uc) || (to && e.to))) o.hiz.push(Math.min(uc && e.uc ? Math.hypot(C.x - e.C.x, C.z - e.C.z) : 9, to && e.to ? Math.hypot(A.x - e.A.x, A.z - e.A.z) : 9) / dt); A0[y] = { A, C, uc, to }; }
    if (say) { o.taban[0] = Math.min(o.taban[0], alt); o.taban[1] = Math.max(o.taban[1], alt); }
    { const s = Math.sin(P.yon), c = Math.cos(P.yon), yan = (v) => (v.x - P.x) * c - (v.z - P.z) * s, on = (v) => (v.x - P.x) * s + (v.z - P.z) * c; o.ara.push(Math.abs(yan(A0.l.A) - yan(A0.r.A))); for (const [y, i] of [['l', 1], ['r', -1]]) if (A0[y].uc && A0[y].to) o.uc.push(i * Math.atan2(yan(A0[y].C) - yan(A0[y].A), on(A0[y].C) - on(A0[y].A)) * der + 6.3); } // + dışa; çizmenin ucu kemikten 6,3° dışarıda
    for (const a of EKLEM) { const q = K[a].quaternion, e = q0[a]; if (e) { const w = e.clone().invert().multiply(q), v = new V3(w.x, w.y, w.z).multiplyScalar(2 * der * Math.sign(w.w || 1)); if (say && w0[a]) { const d = v.distanceTo(w0[a]); if (d > o.sic) { o.sic = d; o.sicAd = `${a}@${(i * dt).toFixed(2)}`; } } w0[a] = v; } q0[a] = q.clone(); }
    o.cene = Math.max(o.cene, CENE0.angleTo(K.cene.quaternion) * der);
    if (poz.salW > 0.98) { const h = yer(K.hand_r), b = yer(K.head).add(new V3(0, 0.08 * S, 0)); o.bilek.push([h.y - b.y, Math.hypot(h.x - b.x, h.z - b.z)]); }
    if (gir && (tg += dt) >= gir) { tg = 0; const d = girme(); if (d > o.girme) { o.girme = d; o.girYer = `${girme.yer}@${(i * dt).toFixed(1)}`; } }
  }
  o.hiz.sort((a, b) => a - b); o.kay = o.hiz.length ? o.hiz.reduce((a, b) => a + b, 0) / o.hiz.length : 0; o.p95 = o.hiz[Math.floor(o.hiz.length * 0.95)] ?? 0; const ort = (L) => L.reduce((a, b) => a + b, 0) / (L.length || 1); o.araO = ort(o.ara); o.ucO = ort(o.uc); return o;
}
const yaz = (ad, o) => bilgi(`${ad.padEnd(16)} kayma ort ${(o.kay * 100).toFixed(1)} · %95 ${(o.p95 * 100).toFixed(1)} cm/sn · taban ${(o.taban[0] * 100).toFixed(1)}…${(o.taban[1] * 100).toFixed(1)} cm · bilekler ${(o.araO * 100).toFixed(1)} cm · ayak ucu ${o.ucO.toFixed(0)}° · sıçrama ${o.sic.toFixed(1)}° ${o.sicAd} · dönüş ${o.donus.toFixed(2)} rad/sn${o.girme ? ` · kol gövdede ${o.girme.toFixed(1)} cm (${o.girYer})` : ''}`);

// ---- 2. ayakta ----
g.yerles(0, 0, 0); g.goster(true); oy = { x: 0, y: 0, z: 60 };
{ const o = olc(24, { gir: 0.5 }); yaz('bekleme', o); bak(o.kay < 0.012 && o.p95 < 0.04, `beklerken ayak kaymıyor (ort ${(o.kay * 100).toFixed(2)} cm/sn)`); bak(o.taban[0] > -0.012 && o.taban[1] < 0.015, 'beklerken taban yerde'); bak(o.araO > 0.13 && o.araO < 0.22, `ayak aralığı ${(o.araO * 100).toFixed(0)} cm`); bak(o.girme < 2, `kollar gövdeye girmiyor (${o.girme.toFixed(1)} cm)`); bak(o.sic < 4, `sıçrama yok (${o.sic.toFixed(1)}°/kare)`); }
// ---- boy, yüz ----
{ const v = new V3(); let ust = 0; for (const o of [AG.g]) for (let i = 0; i < o.geometry.attributes.position.count; i++) ust = Math.max(ust, o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld).y); const kol = +/olcek: ([\d.]+)/.exec(fs.readFileSync(new URL('berfin-koltuk.js', ORNEK), 'utf8'))?.[1]; bak(kol === S && Math.abs(ust - 1.62) < 0.03, `boy topuzla ${ust.toFixed(2)} m, ölçek koltuktakiyle aynı (${kol})`); bak(Math.abs(g.bas().y - (ust - 0.137)) < 0.06, `bas() ${g.bas().y.toFixed(2)} m`);
  let ham = 0, simdi = 0; for (const [x, y, z] of [[-6, 1.5, 3.2], [6, 1.5, 3.2], [-5, 4, 3], [5, 0, 3], [0, 0, 1.2], [0, 6, 4]]) { g.bak(x, y, z); for (let i = 0; i < 6; i++) { olc(0.5); ham = Math.max(ham, agizKayma(true)); simdi = Math.max(simdi, agizKayma()); } } g.bak(null); bak(simdi < 1, `baş sınıra kadar dönünce ağız içi dudağa göre ${simdi.toFixed(2)} mm kayıyor (düzeltmeden ${ham.toFixed(2)} mm; ${cift.length} çift)`); }
// ---- 3. oyuncu çevresinde ----
{ let enBak = 0; const o = olc(16, { her: (t) => { const a = t * 0.4; oy = { x: Math.sin(a) * 3.2, y: 0, z: Math.cos(a) * 3.2 }; enBak = Math.max(enBak, Math.abs(poz.bakAci)); } }); yaz('çevresinde dön', o); const P = g.konum, f = Math.abs(Math.atan2(Math.sin(Math.atan2(oy.x - P.x, oy.z - P.z) - P.yon), Math.cos(Math.atan2(oy.x - P.x, oy.z - P.z) - P.yon)));
  bak(f < 0.65, `yanındaki oyuncuya gövdesini döndürüyor (kalan ${(f * der).toFixed(0)}°)`); bak(o.donus < 2.1, `yerinde dönüş hızı ${o.donus.toFixed(2)} rad/sn`); bak(enBak <= 1.25, `baş ve omurga birlikte en çok ${(enBak * der).toFixed(0)}° çevriliyor`); bak(o.p95 < 0.12, `dönerken ayak kayması %95 ${(o.p95 * 100).toFixed(1)} cm/sn`); }
{ oy = { x: 30, y: 0, z: 10 }; olc(5); bak(Math.abs(g.konum.yon) < 0.2, `oyuncu uzaklaşınca bekleme yönüne döndü (${(g.konum.yon * der).toFixed(0)}°)`);
  g.bak(-6, 1.5, 3); oy = { x: 0, y: 0, z: 9 }; olc(3); const H = yer(K.head); bilgi(`belli yere bakış: gövde ${(g.konum.yon * der).toFixed(0)}°, ek baş dönüşü ${(poz.bakAci * der).toFixed(0)}° (hedef ${(Math.atan2(-6 - H.x, 3 - H.z) * der).toFixed(0)}°)`); bak(Math.abs(g.konum.yon + poz.bakAci - Math.atan2(-6 - H.x, 3 - H.z)) < 0.45, 'verilen yere bakıyor'); g.bak(null);
  g.yerles(0, 0, 0); oy = { x: 2.4, y: 0, z: 0.4 }; g.bak(oy.x, 1.3, oy.z); olc(3); bak(Math.abs(g.konum.yon - Math.atan2(oy.x, oy.z)) < 0.3, `bak ile yanındaki oyuncu verilince gövdesiyle döndü (${(g.konum.yon * der).toFixed(0)}°)`); g.bak(null); }
// ---- 4. el sallama ----
for (const [ad, z] of [['yakına', 7], ['uzağa', 38]]) { g.yerles(0, 0, 0); oy = { x: 1, y: 0, z }; olc(1); g.salla(true); const o = olc(14, { gir: 0.2 }); yaz('sallama ' + ad, o); const dy = o.bilek.map((b) => b[0]), du = o.bilek.map((b) => b[1]), en = (L) => [Math.min(...L), Math.max(...L)].map((x) => (x * 100).toFixed(0)).join('…');
  bak(HAM || (o.bilek.length > 60 && Math.min(...dy) > -0.24 && Math.max(...dy) < 0.32 && Math.min(...du) > 0.13 && Math.max(...du) < 0.5), `${ad} sallarken bilek başın yanında: yükseklik ${en(dy)} cm, yatay uzaklık ${en(du)} cm`); bak(o.girme < 3, `kol gövdeye girmiyor (${o.girme.toFixed(1)} cm)`); bak(o.sic < 5, `sallarken sıçrama yok (${o.sic.toFixed(1)}°/kare ${o.sicAd})`); g.salla(false); olc(1.2); bak(poz.salW === 0, 'kol indi'); }
// ---- 5. konuşma ----
{ oy = { x: 0.4, y: 0, z: 1.9 }; olc(2); let ac = 0, jest = new Set(), n = 0; const h = (t) => Math.max(0, Math.sin(t * 15) * 0.5 + Math.sin(t * 9.1 + 1) * 0.35) * (Math.sin(t * 2.3) > -0.8 ? 0.7 : 0.1);
  const o = olc(20, { gir: 0.15, her: (t) => { g.konus(h(t), t < 7 ? 'mutlu' : t < 14 ? 'uzgun' : null); if (poz.jest) jest.add(poz.jest); if (poz.acik > 0.25) ac++; n++; } }); yaz('konuşma', o); bak(o.cene > 3 && o.cene <= 9, `çene en çok ${o.cene.toFixed(1)}° açılıyor`); bak(ac / n > 0.15 && ac / n < 0.8, `ağız heceliyor (açık kare %${((ac / n) * 100).toFixed(0)})`); bak(jest.size >= 3, `konuşurken el hareketi: ${jest.size} kayıt`); bak(o.girme < 3, `eller gövdeye girmiyor (${o.girme.toFixed(1)} cm)`); bak(o.sic < 5, `sıçrama ${o.sic.toFixed(1)}°/kare ${o.sicAd}`);
  g.konus(0.8, 'mutlu'); ac = n = 0; olc(3, { her: () => { if (poz.acik > 0.25) ac++; n++; } }); bak(ac / n > 0.12 && ac / n < 0.8, `konus bir kez çağrılınca da heceliyor (%${((ac / n) * 100).toFixed(0)})`); const m = poz.ifade.Mutlu; g.konus(0); olc(1.5); bak(m > 0.5 && poz.acik < 0.03 && poz.ifade.Mutlu < 0.4, `susunca ağız kapanıyor, gülümseme ${m.toFixed(2)} → ${poz.ifade.Mutlu.toFixed(2)}`); }

// ---- 6. yürüyüş ----
const soz = (p) => { const s = { deger: undefined }; p.then((v) => { s.deger = v; }); return s; };
const YOL = { // k: kayma sınırı [ort, %95] m/sn; geri dönüşte ve yokuşta en yavaş kayıttan ağır yürürken motorun kendi kayması böyle (ham: geri 7,3 / 25, yokuş 9,8 / 33, yavaş 5,1 / 32 cm/sn)
  düz: { p: [{ x: 0, z: 6 }], s: 9 }, köşe: { p: [[0, 3], [3, 3], [3, 6]], s: 14 }, geri: { p: [{ x: 0.2, z: -4, yon: 0 }], s: 10, k: [0.08, 0.3] }, kısa: { p: [{ x: 0.5, z: 0.5 }], s: 5 }, 'yavaş 0,8': { p: [{ x: 0, z: 4 }], v: 0.8, s: 9, k: [0.06, 0.34] }, 'çabuk 1,7': { p: [{ x: 1, z: 8 }], v: 1.7, s: 9 }, yokuş: { p: [{ x: 0, z: 5 }], s: 9, e: 0.14, k: [0.11, 0.36] }, iniş: { p: [{ x: 0, z: 5 }], s: 9, e: -0.14 }, 'telefon 20 kare': { p: [[0, 3], [2, 4]], s: 10, dt: 1 / 20 } };
for (const [ad, y] of Object.entries(YOL)) { egim = y.e ?? 0; oy = { x: 9, y: 0, z: -9 }; g.yerles(0, 0, 0); olc(0.6); const s = soz(g.yuru(y.p, y.v)); let sure = null; const o = { hiz: [], taban: [9, -9] }; let en = 0, B = null; const bir = olc(y.s, { gir: 0.2, dt: y.dt, her: (tt) => { if (sure === null && !g.konum.yuruyor && tt > 0.05) sure = tt; const Q = g.konum; if (B) en = Math.max(en, Math.hypot(Q.x - B.x, Q.z - B.z) / (y.dt ?? DT)); B = Q; } }); await nefes(); Object.assign(o, bir); yaz(ad, o);
  const S = y.p[y.p.length - 1], sx = S.x ?? S[0], sz = S.z ?? S[1], P = g.konum, d = Math.hypot(P.x - sx, P.z - sz); bak(s.deger === true && d < 0.09, `${ad}: vardı, ${sure?.toFixed(1)} sn, noktaya ${(d * 100).toFixed(0)} cm, en hızlı ${en.toFixed(2)} m/sn`); if (S.yon !== undefined) bak(Math.abs(P.yon - S.yon) < 0.1, `${ad}: istenen yöne döndü`);
  if (!y.dt) bak(o.kay < (y.k?.[0] ?? 0.045) && o.p95 < (y.k?.[1] ?? 0.24), `${ad}: basan ayak kaymıyor (ort ${(o.kay * 100).toFixed(1)}, %95 ${(o.p95 * 100).toFixed(1)} cm/sn)`); bak(o.taban[0] > -0.03 && o.taban[1] < 0.06, `${ad}: taban zeminde (${(o.taban[0] * 100).toFixed(1)}…${(o.taban[1] * 100).toFixed(1)} cm)`); if (!y.dt) bak(o.sic < 12, `${ad}: sıçrama ${o.sic.toFixed(1)}° ${o.sicAd}`); bak(o.donus <= 2.7, `${ad}: dönüş ${o.donus.toFixed(2)} rad/sn`); bak(o.girme < 3, `${ad}: kol gövdeye girmiyor (${o.girme.toFixed(1)} cm)`); }
egim = 0;

// ---- 7. söz askıda kalmaz ----
{ const yeni = () => { g.yerles(0, 0, 0); g.goster(true); olc(0.3); }; let s;
  yeni(); s = soz(g.yuru([{ x: 0, z: 5 }])); olc(1); g.dur(); await nefes(); bak(s.deger === false, 'dur(): söz false ile çözüldü'); const z = g.konum.z; olc(2); bak(Math.abs(g.konum.z - z) < 0.25, 'dur(): olduğu yerde kaldı');
  s = soz(g.yuru([{ x: 0, z: 9 }])); olc(0.5); const s2 = soz(g.yuru([{ x: 0, z: 2 }])); await nefes(); bak(s.deger === false, 'yeni yuru öncekini bitirdi'); olc(7); await nefes(); bak(s2.deger === true, 'ikincisi vardı');
  s = soz(g.yuru([{ x: 0, z: 9 }])); olc(0.4); g.birak(); await nefes(); bak(s.deger === false && !g.grup.visible, 'birak(): söz çözüldü, gizlendi'); yeni(); s = soz(g.yuru([])); await nefes(); bak(s.deger === true, 'boş yol hemen biter');
  s = soz(g.yuru([{ x: 0, z: 4 }])); g.goster(false); olc(7); await nefes(); bak(s.deger === true, 'gizliyken de yürüyüp vardı'); yeni(); oy = { x: 0, y: 0, z: 400 }; s = soz(g.yuru([{ x: 0, z: 4 }])); olc(7); await nefes(); bak(s.deger === true && !g.grup.visible, 'oyuncu uzaktayken vardı, çizilmedi'); oy = { x: 9, y: 0, z: -9 };
  const h = govdeKur({ ...ctx, sahne: new T.Scene() }, { mobil: true }); h.yerles(0, 0, 0); h.goster(true); s = soz(h.yuru([{ x: 0, z: 2 }])); for (let i = 0; i < 360; i++) h.guncelle(DT, { x: 0, z: 900 }); await nefes(); bak(s.deger === true, 'model inmeden de yürüyüş biter'); h.sil();
  // trafikteki araç yolunu keserken bekler
  const ar = new T.Group(); ar.add(new T.Mesh(new T.BoxGeometry(1.8, 1.4, 4.2))); sahne.add(ar); const sil = aracKaynagiEkle((cb) => cb(ar)); ar.rotation.y = Math.PI / 2; yeni(); let enYakin = 9; ar.position.set(-26, 0, 3); s = soz(g.yuru([{ x: 0, z: 7 }])); olc(12, { her: () => { ar.position.x += 9 * DT; ar.updateMatrixWorld(true); const P = g.konum, dx = Math.max(0, Math.abs(P.x - ar.position.x) - 2.1), dz = Math.max(0, Math.abs(P.z - 3) - 0.9); enYakin = Math.min(enYakin, Math.hypot(dx, dz)); } }); await nefes(); sil(); sahne.remove(ar); bak(s.deger === true && enYakin > 0.5, `araç geçerken bekledi, en yakın ${enYakin.toFixed(2)} m, sonra vardı`);
  // oyuncunun arabası üstüne gelince yana çekilir, araba gidince yerine döner
  yeni(); Object.assign(surus, { x: 0.3, z: -20, yon: 0, hiz: 8 }); let iç = 0; olc(12, { her: () => { surus.z += surus.hiz * DT; canliArabaCoz(surus, DT); const P = g.konum; if (Math.abs(P.x - surus.x) < 0.8 && Math.abs(P.z - surus.z) < 2.15) iç++; } }); const P = g.konum; bak(iç === 0, 'araba üstünden geçmedi'); bak(Math.hypot(P.x, P.z) < 0.4 && Math.abs(P.yon) < 0.25, `sonra yerine ve yönüne döndü (${Math.hypot(P.x, P.z).toFixed(2)} m, ${(P.yon * der).toFixed(0)}°)`);
  // duran arabaya yürürken itilmez
  yeni(); Object.assign(surus, { x: 3, z: 3, yon: 0, hiz: 0 }); s = soz(g.yuru([{ x: 1.75, z: 3.3, yon: Math.PI / 2 }])); olc(8, { her: () => canliArabaCoz(surus, DT) }); await nefes(); bak(s.deger === true && Math.hypot(g.konum.x - 1.75, g.konum.z - 3.3) < 0.1 && surus.x === 3 && surus.z === 3, 'duran arabanın kapısına vardı, araba kıpırdamadı'); surus.x = 300; }

// ---- 8. eldeki eşya, yük ----
{ const kutu = new T.Group(); const m = new T.Mesh(new T.BoxGeometry(0.34, 0.2, 0.1)); m.position.y = 0.1; kutu.add(m); g.yerles(0, 0, 0); g.goster(true); g.tasi(kutu); const o = olc(4, { gir: 0.3 }); const e = yer(K.hand_l), k = new T.Box3().setFromObject(kutu); bak(e.y - k.max.y < 0.12 && k.min.y > 0.4, `eldeki eşya: el ${(e.y).toFixed(2)} m, eşyanın üstü ${k.max.y.toFixed(2)}, altı ${k.min.y.toFixed(2)} m`); bak(o.girme < 3, `taşırken kol gövdeye girmiyor (${o.girme.toFixed(1)} cm)`); g.tasi(null);
  oy = { x: 0, y: 0, z: 5 }; const L = []; for (let i = 0; i < 600; i++) { const t = performance.now(); g.guncelle(DT, oy); L.push(performance.now() - t); } L.sort((a, b) => a - b); bilgi(`bir kare: orta ${L[300].toFixed(2)} ms, %95 ${L[570].toFixed(2)} ms`); oy.z = 200; const t = performance.now(); for (let i = 0; i < 2000; i++) g.guncelle(DT, oy); bilgi(`uzakta: ${((performance.now() - t) / 2000).toFixed(4)} ms`); bak(!g.grup.visible, '160 m ötede çizilmiyor'); }
bak(!uyari.length, `uyarı yok${uyari.length ? ': ' + uyari.join(' | ') : ''}`); g.sil(); bak(!g.grup.parent, 'sil(): sahneden çıktı');
console.log(hata ? `${hata} SORUN` : 'bitti, sorun yok'); process.exit(hata ? 1 : 0);
