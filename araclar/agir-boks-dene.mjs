// Boks köşesinin denemesi, tarayıcısız (ornek/boks-hareket.js, boks-mac.js, boks-kose.js). Karakter GLB'si node'da kurulur, hareketler kare kare oynar.
//   node araclar/agir-boks-dene.mjs sayi [ana,rocketbox2,…]   erişim, dirsek ve bilek açısı, ayak kayması, el-baş uzaklığı, sıçrama; boks kapalıyken fark 0
//   node araclar/agir-boks-dene.mjs serit <ad> <senaryo,…> [öneki]   işlemcide çizilmiş poz şeridi → ciktilar/gece/<önek>.png (KAM=derece, YAKIN=1, HIZ=ara sn)
//   node araclar/agir-boks-dene.mjs mac       raunt akışı: kazanma, kaybetme, bırakma, kademeler (binlerce maç, saniyeler)
//   node araclar/agir-boks-dene.mjs torba     torba sarkacı ve antrenman puanı
//   node araclar/agir-boks-dene.mjs mesafe [kademe]   gerçek maçta duruş ve temas uzaklıkları, köşeye sıkışma, kamera kadrajı → ciktilar/gece/boks-mac.png (ORAN=2.16 telefon)
//   node araclar/agir-boks-dene.mjs kose      salon: kapıdan giriş, torba, maç, çıkış (yaya kipiyle birlikte), çizim sayısı
//   node araclar/agir-boks-dene.mjs perde     kapıdan girerken, çıkarken, maça çıkarken ışınlanma
import fs from 'node:fs'; import zlib from 'node:zlib'; import { registerHooks } from 'node:module'; import { fileURLToPath } from 'node:url';
const ORNEK = new URL('../ornek/', import.meta.url).href;
registerHooks({ resolve(s, c, n) { return s === 'three' ? { url: ORNEK + 'lib/three.module.js', shortCircuit: true } : s.startsWith('three/addons/') ? { url: ORNEK + 'lib/jsm/' + s.slice(13), shortCircuit: true } : n(s, c); } });
// ---- sayfa yerine geçen vekiller ----
const vekil = () => new Proxy(function () {}, { get: (h, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 10 : k === 'data' ? new Uint8ClampedArray(4) : vekil()), apply: () => vekil(), set: () => true, construct: () => vekil() });
const siniflar = new Set();
const eleman = () => ({ width: 1, height: 1, style: {}, dataset: {}, children: [], textContent: '', innerHTML: '', classList: { add: (...a) => a.forEach((x) => siniflar.add(x)), remove: (...a) => a.forEach((x) => siniflar.delete(x)), toggle: (x, v) => (v ? siniflar.add(x) : siniflar.delete(x)), contains: (x) => siniflar.has(x) }, getContext: () => vekil(), addEventListener() {}, removeEventListener() {}, appendChild(c) { this.children.push(c); return c; }, append() {}, remove() {}, querySelector: () => eleman(), setAttribute() {} });
const resim = () => { const d = {}; return { style: {}, width: 4, height: 4, addEventListener(t, f) { d[t] = f; }, removeEventListener() {}, set src(v) { queueMicrotask(() => d.load?.call(this, {})); } }; };
globalThis.document = { createElement: eleman, createElementNS: resim, addEventListener() {}, getElementById: () => null, documentElement: eleman(), body: eleman(), head: eleman() };
globalThis.self = globalThis; globalThis.window = globalThis; globalThis.addEventListener ??= () => {}; globalThis.removeEventListener ??= () => {}; globalThis.requestAnimationFrame ??= (f) => 0; globalThis.ProgressEvent ??= class {}; globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
const depo = {}; Object.defineProperty(globalThis, 'localStorage', { value: { getItem: (k) => depo[k] ?? null, setItem: (k, v) => { depo[k] = String(v); }, removeItem: (k) => delete depo[k] }, configurable: true });
URL.createObjectURL = () => 'blob:x'; URL.revokeObjectURL = () => {};
globalThis.fetch = async (u) => { const b = fs.readFileSync(fileURLToPath((typeof u === 'string' ? u : u.url ?? u.href).split('?')[0])); return { ok: true, status: 200, headers: { get: () => null }, body: undefined, json: async () => JSON.parse(b), text: async () => b.toString(), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
const tohumla = (t) => { let s = t >>> 0; Math.random = () => { s = (s + 0x6d2b79f5) | 0; let x = Math.imul(s ^ (s >>> 15), 1 | s); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };
const T = await import(ORNEK + 'lib/three.module.js'), Mac = await import(ORNEK + 'boks-mac.js');
const KIP = process.argv[2] ?? 'sayi', DT = 1 / 60, V3 = T.Vector3, der = 180 / Math.PI;
let hata = 0; const bak = (k, m) => { console.log(`${k ? 'tamam' : 'SORUN'} ${m}`); if (!k) hata++; };
const yer = (o, v = new V3()) => v.setFromMatrixPosition(o.matrixWorld);

async function karakterKur(ad, boks = true) {
  const G = await import(ORNEK + 'glb-karakter.js'); const k = G.glbKarakterOlustur({ ad, mobil: true, boks }); await k.hazir; k.kemik = {}; k.model.traverse((o) => { if (o.isBone) k.kemik[o.name] = o; }); return k;
}
// senaryo: kareler boyunca (t, b, k) çağrılır; b: boksor
const KIS = { ...Object.fromEntries(Object.keys(Mac.VURUS).map((v) => [v, { son: 0.9 + Mac.VURUS[v].s, bas: 0.9 - Mac.VURUS[v].hz, vur: [[0.9, v]] }])),
  gir: { bas: 0, son: 1.3 }, gard: { bas: 0.8, son: 2, gard: [0.9, 1.7] }, dortlu: { bas: 0.85, son: 2.6, vur: [[0.9, 'ld'], [1.12, 'rd'], [1.4, 'lk'], [1.75, 'ra']] },
  kac: { bas: 0.8, son: 2.4, kac: [[0.9, 1], [1.6, -1]] }, darbe: { bas: 0.9, son: 2.6, darbe: [[1, { yon: 1, guc: 0.6, tur: 'direkt' }], [1.55, { yon: -1, guc: 1, tur: 'krose' }], [2.1, { yon: 1, guc: 1, tur: 'aparkat' }]] },
  yorgun: { bas: 1, son: 3, yorgun: 1 }, pes: { bas: 0.8, son: 3, poz: [0.9, 'pes'] }, kalk: { bas: 2.4, son: 4, poz: [0.5, 'pes', 2.5] }, selam: { bas: 0.7, son: 2.2, poz: [0.8, 'selam'] }, zafer: { bas: 0.7, son: 2.2, poz: [0.8, 'zafer'] }, dinlen: { bas: 0.7, son: 2.2, poz: [0.8, 'dinlen'] },
  ileri: { bas: 0.8, son: 2.4, yuru: [0.9, 0, 1.2] }, geri: { bas: 0.8, son: 2.4, yuru: [0.9, 0, -1] }, sol: { bas: 0.8, son: 2.4, yuru: [0.9, 0.9, 0] }, cik: { bas: 1.1, son: 2.4, bit: 1.2 } };
function* oyna(k, s) {
  const b = Mac.boksor(); let x = 0, z = 0; k.grup.position.set(0, 0, 0); k.grup.rotation.set(0, 0, 0);
  for (let i = 0; i < 60; i++) { k.grup.updateMatrixWorld(true); k.animasyon(DT, { hiz: 0, zeminY: () => 0 }); }
  const n = Math.round(s.son / DT), vur = [...(s.vur ?? [])], dar = [...(s.darbe ?? [])]; if (s.yorgun) { b.yorgun = 1; b.nefes = 0; }
  for (let i = 0; i <= n; i++) {
    const t = i * DT; Mac.boksorIlerle(b, DT); if (s.yorgun) b.nefes = 0;
    if (vur.length && t >= vur[0][0] - 1e-6 && Mac.vurabilir(b, Mac.VURUS[vur[0][1]].el)) Mac.vur(b, vur.shift()[1]);
    while (dar.length && t >= dar[0][0]) b.darbeler.push(dar.shift()[1]);
    b.gard = s.gard && t > s.gard[0] && t < s.gard[1] ? 1 : 0; for (const [kt, y] of s.kac ?? []) if (Math.abs(t - kt) < DT / 2) { b.kac = y; b.kacT = 0.42; }
    b.poz = s.poz && t > s.poz[0] && t < (s.poz[2] ?? 99) ? s.poz[1] : null;
    if (s.yuru && t > s.yuru[0]) { x += s.yuru[1] * DT; z += s.yuru[2] * DT; }
    k.grup.position.set(x, 0, z); k.grup.updateMatrixWorld(true);
    k.animasyon(DT, { hiz: 0, zeminY: () => 0, boks: s.bit && t > s.bit ? null : b }); k.grup.updateMatrixWorld(true);
    yield [t, b];
  }
}
const eldiven = (k, y, h = new V3()) => { const a = yer(k.kemik['hand_' + y]), c = yer(k.kemik['middle_01_' + y]).sub(a).normalize(); return h.copy(a).addScaledVector(c, 0.082); };

if (KIP === 'sayi') {
  for (const ad of (process.argv[3] ?? 'ana').split(',')) {
    tohumla(7); const k = await karakterKur(ad), K = k.kemik, ayak = k.boks.bacaklar; console.log(`== ${ad}`);
    for (const [sn, s] of Object.entries(KIS)) {
      const o = { kay: 0, kayTop: 0, bas: 9, eld: 9, sic: 0, sicAd: '', alt: 9, bilek: 0, dirsek: null, uz: null, yuk: null, bur: 0, govde: 9, vmax: 0 }, once = {}, w1 = {}, eskiUc = {}; let eskiEl = null;
      for (const [t, b] of oyna(k, s)) {
        const kafa = k.boks.kafa;
        for (const f of ayak) { const c = yer(K['ball_' + f.y]), e = eskiUc[f.y], dur = f.t === 0 && f.w > 0.999 && !(f.i && b.eylem.t); if (dur && e) { const d = Math.hypot(c.x - e.x, c.z - e.z); o.kay = Math.max(o.kay, d * 60); o.kayTop += d; } eskiUc[f.y] = dur ? c : null; o.alt = Math.min(o.alt, c.y); }
        const L = eldiven(k, 'l'), R = eldiven(k, 'r'); if (t > 0.6 && !s.bit) { o.eld = Math.min(o.eld, L.distanceTo(R)); for (const [y, E] of [['l', L], ['r', R]]) if (b.poz !== 'pes') o.bas = Math.min(o.bas, E.distanceTo(kafa)); }
        for (const y of ['l', 'r']) { const a = yer(K['lowerarm_' + y]), m = yer(K.spine_02), c = yer(K.spine_03); const ek = Math.hypot(a.x - (m.x + c.x) / 2, a.z - (m.z + c.z) / 2); if (t > 0.6) o.govde = Math.min(o.govde, ek); o.bur = Math.max(o.bur, Math.abs(k.boks.kollar[y === 'l' ? 0 : 1].bur ?? 0) * der); }
        for (const [a, bn] of Object.entries(K)) { if (/_0[123]_/.test(a)) continue; const q = bn.quaternion.clone(), e = once[a]; if (e) { const w = e.clone().invert().multiply(q), v = new V3(w.x, w.y, w.z).multiplyScalar(2 * der * Math.sign(w.w || 1)); if (w1[a] && t > 0.05) { const d = v.distanceTo(w1[a]); if (d > o.sic) { o.sic = d; o.sicAd = `${a}@${t.toFixed(2)}`; } } w1[a] = v; } once[a] = q; }
        const a = s.vur && b.eylem[Mac.VURUS[s.vur[0][1]].el], W = a && Mac.VURUS[a.ad];
        if (W && W.el !== 't') { const E = W.el === 'l' ? L : R; if (eskiEl) o.vmax = Math.max(o.vmax, E.distanceTo(eskiEl) * 60); eskiEl = E.clone(); }
        if (W && a.t >= W.v && a.t < W.v + DT * 1.01 && s.vur.length === 1) {
          if (W.el === 't') { const u = yer(K.ball_r), h = yer(K.foot_r); o.uz = Math.max(u.z, h.z); o.yuk = h.y; const d = yer(K.calf_r), c = yer(K.thigh_r); o.dirsek = c.sub(d).angleTo(h.sub(d)) * der; o.bilek = 0; }
          else { const y = W.el, d = yer(K['lowerarm_' + y]), h = yer(K['hand_' + y]), u = yer(K['upperarm_' + y]), m = yer(K['middle_01_' + y]); o.uz = (W.el === 'l' ? L : R).z + 0.074; o.yuk = (W.el === 'l' ? L : R).y; o.dirsek = u.sub(d).angleTo(h.clone().sub(d)) * der; o.bilek = m.sub(h).angleTo(h.clone().sub(d)) * der; }
        }
      }
      console.log(`${sn.padEnd(9)} ${o.uz === null ? '' : `uzanma ${o.uz.toFixed(2)} m · yükseklik ${o.yuk.toFixed(2)} · dirsek/diz ${o.dirsek.toFixed(0)}° · bilek ${o.bilek.toFixed(0)}° · el hızı ${o.vmax.toFixed(1)} m/s · `}ayak kayması ${(o.kayTop * 100).toFixed(1)} cm (en çok ${o.kay.toFixed(2)} m/s) · uç en alçak ${(o.alt * 100).toFixed(1)} · eldiven-baş ${o.bas.toFixed(2)} · eldivenler arası ${o.eld.toFixed(2)} · dirsek-omurga ${o.govde.toFixed(2)} · burulma ${o.bur.toFixed(0)}° · sıçrama ${o.sic.toFixed(0)}°/kare ${o.sicAd}`);
      if (o.uz !== null && !/tekme/.test(sn)) bak(o.bilek < 8, `${sn}: bilek düz (${o.bilek.toFixed(1)}°)`);
      bak(o.kay < 0.12, `${sn}: basan ayak kaymıyor (${o.kay.toFixed(3)} m/s)`); if (o.bas < 9) bak(o.bas > 0.165, `${sn}: eldiven yüze girmiyor (${o.bas.toFixed(3)} m)`);
    }
    // boks kapalıyken fark: aynı tohumla boks modüllü ve modülsüz iki karakter aynı yürüyüşü oynar
    const oynat = async (boks, sonra) => { tohumla(99); const c = await karakterKur(ad, boks); tohumla(5); const iz = []; if (sonra) for (const _ of oyna(c, KIS.cik)); let z = 0;
      for (let i = 0; i < 420; i++) { const t = i * DT, v = t < 1 ? 0 : t < 3 ? 1.55 : t < 5 ? 5.4 : 0; z += v * DT; c.grup.position.set(0, 0, z); c.grup.rotation.y = 0.3 * Math.sin(t); c.grup.updateMatrixWorld(true); c.animasyon(DT, { hiz: v, kosuyor: v > 2, girdi: v > 0, hedef: v, fark: 0, kalan: 0.2, zeminY: () => 0 }); iz.push(Object.values(c.kemik).flatMap((b) => [...b.quaternion.toArray(), ...b.position.toArray()])); } return iz; };
    const A = await oynat(false), C = await oynat(true); let f = 0; A.forEach((x, i) => x.forEach((v, j) => { f = Math.max(f, Math.abs(v - C[i][j])); })); bak(f === 0, `boks yokken poz farkı ${f} (420 kare, yürüme ve koşu)`);
    { tohumla(3); const c = await karakterKur(ad); for (const _ of oyna(c, KIS.cik)); bak(!c.boks.aktif, 'duruştan çıkınca boks tamamen kapanıyor'); }
    { const c = k, s = KIS.dortlu; let t0 = performance.now(), n = 0; for (let r = 0; r < 4; r++) for (const _ of oyna(c, s)) n++; const a = performance.now() - t0; console.log(`süre: boks karesi ${(a / n).toFixed(3)} ms (klip dahil, yer matrisleriyle)`); }
  }
}
export { T, Mac, V3, KIS, DT, yer, oyna, karakterKur, eldiven, tohumla, siniflar, bak, ORNEK };
const son = () => { console.log(hata ? `${hata} SORUN` : 'bitti'); process.exit(hata ? 1 : 0); }, patla = (h) => { console.error(h); process.exit(2); };
if (KIP === 'sayi') son(); // öbür kipler bu dosyayı içe aktarır: beklenmez, dosya bitince başlar
else if (KIP === 'serit') import('./agir-boks-serit.mjs').then((m) => m.serit()).then(son, patla);
else import('./agir-boks-akis.mjs').then((m) => m[KIP]()).then(son, patla);
