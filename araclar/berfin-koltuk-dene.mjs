// Berfin sağ ön koltukta (ornek/berfin-koltuk.js): tarayıcısız oturuş ölçümü. Gerçek araç modeli ve gerçek GLB node'da kurulur; gövdenin
// köşeleri aracın iç mekân yüzeylerine karşı ölçülür. Tür başına ~10 sn: bir koşuda en çok dört tür.
//   node araclar/berfin-koltuk-dene.mjs [sedan,hatchback,suv | aday:minibus] [mobil]     aday: listede (ACIK) olmayan türü de ölçer
import fs from 'node:fs'; import { registerHooks } from 'node:module'; import { fileURLToPath } from 'node:url';
const KOK = new URL('../ornek/', import.meta.url).href;
registerHooks({ resolve: (s, c, n) => (s === 'three' ? { url: KOK + 'lib/three.module.js', shortCircuit: true } : s.startsWith('three/addons/') ? { url: KOK + 'lib/jsm/' + s.slice(13), shortCircuit: true } : n(s, c)) });
const vekil = () => new Proxy(function () {}, { get: (h, k) => k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil(), apply: () => vekil(), set: () => true, construct: () => vekil() });
globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => vekil(), addEventListener() {} }), createElementNS: () => ({ style: {}, addEventListener() {}, removeEventListener() {} }), addEventListener() {} };
globalThis.requestAnimationFrame ??= () => 0; globalThis.Path2D ??= class {}; globalThis.self ??= globalThis; globalThis.ProgressEvent ??= class { constructor(t, o) { Object.assign(this, o); } }; globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
const uyari = console.warn; console.warn = (...a) => { if (/berfin/.test(String(a[0]))) uyari(...a); };
globalThis.fetch = async (r) => { const u = typeof r === 'string' ? r : r.url ?? String(r); if (!u.startsWith('file:')) return new Response(new Uint8Array(4)); const y = fileURLToPath(u.split('?')[0]); return fs.existsSync(y) ? new Response(fs.readFileSync(y)) : new Response('', { status: 404 }); };
const T = await import(KOK + 'lib/three.module.js'), M = await import(KOK + 'araclar-modeller.js'), Kl = await import(KOK + 'berfin-koltuk.js');
const [turler = 'sedan,hatchback,suv', kip] = process.argv.slice(2), mobil = kip === 'mobil', aday = turler.startsWith('aday:');
let kotu = 0; const cm = (v) => (Number.isFinite(v) ? (v * 100).toFixed(1) : '—'), kontrol = (ad, iyi, ek = '') => { console.log(`  ${iyi ? 'tamam' : 'HATA '} ${ad.padEnd(26)} ${ek}`); if (!iyi) kotu++; };

export function koseler(model) { // gövdenin köşeleri, kök kimlikteyken (araç yereli): { ad: ağırlığı en çok olan kemik, x, y, z }
  const S = [], p = new T.Vector3();
  model.traverse((o) => { if (!o.isSkinnedMesh || o.name !== 'govde') return; const { position, skinIndex: I, skinWeight: W } = o.geometry.attributes, ad = o.skeleton.bones.map((b) => b.name);
    for (let i = 0; i < position.count; i++) { let e = 0, b = 0; for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (w > e) { e = w; b = I.getComponent(i, k); } } o.getVertexPosition(i, p).applyMatrix4(o.matrixWorld); S.push([ad[b], p.x, p.y, p.z]); } });
  return S;
}
function olc(P, r) { // boşluklar (m); eksi: iç içe
  const [, ey, ez] = r.goz.toArray(), O = { minder: 9, sirt: 9, bas: 9, tavan: 9, diz: 9, taban: 9, ayakUc: 9, elAlt: [9, 9], elOrt: [], kapi: 9, konsol: 9, kucak: 9 };
  const onb = new Map(), tut = (k, f) => { let v = onb.get(k); if (v === undefined) onb.set(k, v = f()); return v; }, H = (v, a = 0.015) => Math.round(v / a), TUM = r.U.concat(r.C);
  const uyluk = new Map(); for (const [ad, x, y, z] of P) if (/^(thigh|calf|pelvis)/.test(ad)) { const k = H(x) + ',' + H(z); if (y > (uyluk.get(k) ?? -9)) uyluk.set(k, y); }
  const elY = { l: [], r: [] };
  for (const [ad, x, y, z] of P) {
    const qx = H(x) * 0.015, qy = H(y) * 0.015, qz = H(z) * 0.015;
    if (/^(pelvis|thigh)/.test(ad) && Math.abs(x - r.x) < 0.12 && z > r.sirt + 0.04 && z < ez + 0.27) O.minder = Math.min(O.minder, y - tut(`m${H(x)},${H(z)}`, () => r.asagi(qx, r.minder + 0.14, qz)));
    if (/^(pelvis|spine)/.test(ad) && Math.abs(x - r.x) < 0.12 && y > r.minder + 0.06 && y < r.minder + 0.5) O.sirt = Math.min(O.sirt, z - tut(`s${H(x)},${H(y)}`, () => r.arka(qy, qx)));
    if (/^(head|neck)/.test(ad)) { O.bas = Math.min(O.bas, z - tut(`b${H(x)},${H(y)}`, () => { const q = r.arka(qy, qx); return q > ez - 0.6 ? q : -9; })); if (y > r.minder + 0.7) O.tavan = Math.min(O.tavan, tut(`t${H(x)},${H(z)}`, () => r.minder + 0.6 + r.isin(TUM, qx, r.minder + 0.6, Math.max(qz, r.sirt - 0.05), 0, 1, 0)) /* başlığın önünden yukarı */ - y); }
    if (/^(calf|thigh)/.test(ad) && z > ez + 0.4) O.diz = Math.min(O.diz, tut(`d${H(x)},${H(y)}`, () => ez + 0.4 + r.isin(r.U, qx, qy, ez + 0.4, 0, 0, 1)) - z);
    if (/^(foot|ball)/.test(ad)) { O.taban = Math.min(O.taban, y - tut(`h${H(x)},${H(z)}`, () => r.asagi(qx, r.taban + 0.12, qz))); O.ayakUc = Math.min(O.ayakUc, r.duvar - z); }
    if (/^(upperarm|lowerarm)/.test(ad)) { O.kapi = Math.min(O.kapi, x - tut(`k${H(y)},${H(z)}`, () => r.x - 0.12 - r.isin(r.U, r.x - 0.12, qy, qz, -1, 0, 0))); O.konsol = Math.min(O.konsol, tut(`c${H(y)},${H(z)}`, () => r.x + 0.12 + r.isin(r.U, r.x + 0.12, qy, qz, 1, 0, 0)) - x); }
    const e = /^(hand|index|middle|ring|pinky|thumb).*_([lr])$/.exec(ad); if (e) { const u = uyluk.get(H(x) + ',' + H(z)); if (u !== undefined) elY[e[2]].push(y - u); }
  }
  for (const [i, y] of ['l', 'r'].entries()) { const L = elY[y].sort((a, b) => a - b); O.elAlt[i] = L.length ? L[Math.floor(L.length * 0.02)] : NaN; }
  return O;
}
const m2 = (O, on = '') => `${on}minder ${cm(O.minder)} · sırt ${cm(O.sirt)} · baş–başlık ${cm(O.bas)} · baş–tavan ${cm(O.tavan)} · diz–torpido ${cm(O.diz)} · taban ${cm(O.taban)} · ayak ucu–duvar ${cm(O.ayakUc)} · el–uyluk ${O.elAlt.map(cm)} · kol–kapı ${cm(O.kapi)} · kol–konsol ${cm(O.konsol)}`;

export const kur = async (tur, mob = mobil) => {
  if (aday) Kl.ACIK.add(tur);
  const model = M.aracModeliOlustur(tur, { mobil: mob }), sahne = new T.Scene(), grup = new T.Group(); grup.add(model.grup); sahne.add(grup);
  const surus = { x: 812.4, y: 1560, z: -2310.7, yon: 0.8, hiz: 0, yawHiz: 0, ivmeSon: 0 }; grup.position.set(surus.x, surus.y, surus.z); grup.rotation.set(0.05, surus.yon, 0.03); // dünya matrisi bilerek eski bırakılır
  const ctx = { sahne, kip: { aktifAd: 'arac' }, d: { araba: { model, grup, tur }, surus } }, k = Kl.koltukKur(ctx, { mobil: mob }); await k.hazirla(); return { ctx, k, model, sahne, grup, surus };
};
export { olc, T, M, Kl };
const ana = process.argv[1] && fileURLToPath(import.meta.url).toLowerCase() === process.argv[1].replace(/\//g, '\\').toLowerCase();
if (ana) {
  for (const tur of turler.replace('aday:', '').split(',')) {
    console.log(`${tur}${mobil ? ' (telefon)' : ''}`); const { ctx, k, model, sahne, grup, surus } = await kur(tur), u = k.uygun(); if (!u.ok) { kontrol('uygun', false, u.neden); continue; }
    kontrol('oturdu', k.otur() === true && k.oturuyor); const { olcu: r, kemik, model: B } = k.deneme, kimlik = () => { k.grup.matrixWorld.identity(); B.updateMatrixWorld(true); }, geri = () => { grup.updateMatrixWorld(true); };
    { const w = new T.Vector3().setFromMatrixPosition(kemik.head.matrixWorld), e = grup.worldToLocal(w.clone()); kontrol('dünyada araçla aynı yerde', w.distanceTo(grup.position) < 4 && Math.abs(e.x - r.x) < 0.1, `baş araç yerelinde ${e.toArray().map((v) => v.toFixed(2))}`); }
    kimlik(); let O = olc(koseler(B), r); console.log('       ' + m2(O));
    kontrol('kalça–minder', O.minder > -0.03 && O.minder < 0.01, cm(O.minder) + ' cm'); kontrol('sırt–arkalık', O.sirt > -0.02 && O.sirt < 0.03, cm(O.sirt)); kontrol('baş–başlık', O.bas > 0, cm(O.bas)); kontrol('baş–tavan', O.tavan > 0.03, cm(O.tavan));
    kontrol('diz–torpido', O.diz > 0.03, cm(O.diz)); kontrol('taban–halı', Math.abs(O.taban) < 0.012, cm(O.taban)); kontrol('ayak ucu–ön duvar', O.ayakUc > 0.01, cm(O.ayakUc)); kontrol('el–uyluk', O.elAlt.every((v) => v > -0.012 && v < 0.02), O.elAlt.map(cm).join(' / ')); kontrol('kol–kapı', O.kapi > 0, cm(O.kapi)); kontrol('kol–konsol', O.konsol > 0, cm(O.konsol));
    const g = r.goz, bas = new T.Vector3().setFromMatrixPosition(kemik.head.matrixWorld); console.log(`       kabin gözünden baş: ${(Math.atan2(g.x - bas.x, bas.z - g.z) * 57.3).toFixed(0)}° sağda, ${(Math.atan2(bas.y + 0.06 - g.y, Math.hypot(g.x - bas.x, g.z - bas.z)) * 57.3).toFixed(0)}° yukarıda, ${bas.distanceTo(g).toFixed(2)} m`);
    // 40 sn sürüş: gaz, fren, viraj, bozuk yol, konuşma; en kötü değerler
    const E = { minder: 9, sirt: 9, bas: 9, tavan: 9, kapi: 9, konsol: 9, el: 9, diz: 9 }, agiz = [], donus = []; let nan = 0, sofor = 0, sicrama = 0, once = null;
    for (let i = 0; i < 1200; i++) { const t = i / 30; Object.assign(surus, { hiz: 14 + 10 * Math.sin(t * 0.5), ivmeSon: i % 300 < 60 ? -11 : i % 300 < 120 ? 7 : 0, yawHiz: 0.6 * Math.sin(t * 0.9), zeminTur: t > 20 ? 'toprak' : 'asfalt' }); k.konus(t % 9 < 5 ? 0.8 : 0, ['mutlu', 'uzgun', 'saskin', null][Math.floor(t / 9) % 4]); k.guncelle(1 / 30);
      if (!Number.isFinite(kemik.hand_l.matrixWorld.elements[12] + kemik.head.quaternion.x)) nan++; agiz.push(kemik.cene ? k.grup && B.getObjectByName('govde').morphTargetInfluences[7] : 0); const H = k.deneme.H; donus.push(H.yaw); if (H.yaw > 0.8) sofor++;
      const h = grup.worldToLocal(new T.Vector3().setFromMatrixPosition(kemik.hand_r.matrixWorld)); if (once) sicrama = Math.max(sicrama, h.distanceTo(once)); once = h;
      if (i % 170 === 60) { kimlik(); const q = olc(koseler(B), r); for (const a of ['minder', 'sirt', 'bas', 'tavan', 'kapi', 'konsol', 'diz']) E[a] = Math.min(E[a], q[a]); E.el = Math.min(E.el, ...q.elAlt.filter(Number.isFinite)); geri(); } }
    kontrol('sürüşte sayı bozulmadı', !nan); kontrol('sürüşte gövde koltukta', E.sirt > -0.05 && E.bas > -0.01 && E.tavan > 0.02 && E.kapi > -0.01 && E.konsol > -0.01, Object.entries(E).map(([a, v]) => `${a} ${cm(v)}`).join(' · ')); kontrol('sürüşte el bacağa girmiyor', E.el > -0.02, cm(E.el));
    kontrol('sürücüye bakıyor, yola da', sofor > 120 && sofor < 1000, `${(sofor / 12).toFixed(0)}% sürücüde, dönüş ${(Math.min(...donus) * 57.3).toFixed(0)}…${(Math.max(...donus) * 57.3).toFixed(0)}°`); kontrol('el sıçramıyor', sicrama < 0.05, cm(sicrama) + ' cm/kare'); kontrol('ağız konuşurken oynuyor', Math.max(...agiz) > 0.1);
    { const q = k.kapi(), f = [Math.sin(surus.yon), Math.cos(surus.yon)], dx = q.x - surus.x, dz = q.z - surus.z, sag = -(dx * f[1] - dz * f[0]), ileri = dx * f[0] + dz * f[1]; kontrol('kapı sağda, dışarıda', sag > 1.1 && sag < 2 && Math.abs(ileri - g.z) < 0.8 && Math.abs(Math.sin(q.yon - surus.yon) - 1) < 1e-6, `sağa ${sag.toFixed(2)} m, ileri ${ileri.toFixed(2)} m`); }
    { let uc = 0, ciz = 0, kes = 0; B.traverse((o) => { if (!o.isMesh) return; ciz++; uc += o.geometry.index.count / 3; const sh = { uniforms: {}, vertexShader: '', fragmentShader: '' }; o.material.onBeforeCompile(sh); if (sh.uniforms.uKesme?.value.w !== 0 || sh.uniforms.uKesme === undefined) kes++; }); kontrol('bütçe', ciz <= 2 && uc <= (mobil ? 30000 : 60000), `${ciz} çizim, ${uc} üçgen`); kontrol('sürücünün kesme küresi değmiyor', !kes); }
    k.teyp(true, { donuyor: true }); await new Promise((c) => setTimeout(c, 200)); for (let i = 0; i < 60; i++) { k.konus(0); k.guncelle(1 / 30); } { const q = k.deneme.teyp; if (!q) kontrol('teyp', false, 'model yüklenmedi'); else {
      kimlik(); q.grup.updateMatrixWorld(true); const tk = new T.Box3().setFromObject(q.govde ?? q.grup, true), P = koseler(B), [, ey, ez] = g.toArray(); let el = 9; const ters = q.grup.matrixWorld.clone().invert(), v = new T.Vector3(), [en, boy, der] = q.olcu.kasa; // elin kasaya girmesi
      for (const [ad, x, y, z] of P) if (/^(hand|index|middle|ring|pinky|thumb)/.test(ad)) { v.set(x, y, z).applyMatrix4(ters); el = Math.min(el, Math.max(Math.abs(v.x) - en / 2, -v.y, v.y - boy, Math.abs(v.z) - der / 2)); }
      const uy = Math.max(...P.filter(([ad, x, , z]) => /^thigh/.test(ad) && Math.abs(x - tk.min.x - en / 2) < 0.13 && z > tk.min.z + 0.02 && z < tk.max.z - 0.02).map(([, x, y, z]) => v.set(x, y, z).applyMatrix4(ters).z)) + der / 2; let c = 0, uc = 0; q.grup.traverse((o) => { if (o.isMesh) { c++; uc += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3; } });
      kontrol('teyp dizlerde', uy < 0.012 && uy > -0.02, `uyluk kasaya ${cm(uy)} giriyor`); kontrol('eller teybe girmiyor', el > -0.01, cm(el)); kontrol('teyp torpidoya değmiyor', r.torpidoZ(tk.min.y + 0.05) - tk.max.z > 0.05, cm(r.torpidoZ(tk.min.y + 0.05) - tk.max.z)); kontrol('teyp bütçesi', c <= 2 && uc <= 1500, `${c} çizim, ${uc} üçgen`); geri(); void ey; void ez; } }
    ctx.d.araba.model = M.aracModeliOlustur('sedan', { mobil: true }); k.guncelle(1 / 30); kontrol('araç değişince ayrılıyor', !k.oturuyor && !k.grup.parent); ctx.d.araba.model = model; ctx.d.araba.tur = tur; k.otur(); k.kalk(); let kalan = 0; sahne.traverse((o) => { if (/berfin/.test(o.name)) kalan++; }); kontrol('kalkınca sahnede parça yok', !kalan && !k.oturuyor);
  }
  console.log(kotu ? `TOPLAM ${kotu} HATA` : 'TOPLAM: sorun yok'); process.exit(kotu ? 1 : 0);
}
