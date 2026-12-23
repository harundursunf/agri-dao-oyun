// Tripo karakterlerine (apo, berfin, ana-erkek, anayaz-erkek) hareketli ağız ve mimik ekler.
//   1. Yüz ağı dudak çizgisi boyunca kesilir: çizgiyi geçen üçgenler bölünür, kesik noktaları üst ve alt için ayrı köşe olur.
//   2. 'cene' kemiği eklenir (head'in çocuğu, kulak önündeki eklemde; dünya eksenlerine paralel, x ekseninde + açı ağzı açar).
//      Alt dudak ve çene ona bağlanır; ağırlık ağız köşesinde, yanakta ve boyunda yumuşakça sıfıra iner.
//   3. Ağız içi ve varsa göz ayrıntıları aynı malzemede köşe renkleriyle çizilir (+1 çizim).
// Oyun kemiği oturan-oyuncu.js'te sesin şiddetiyle döndürür. Kapalıyken görünüş eskisiyle aynıdır.
// Kullanım: node araclar/agiz-ekle.mjs apo      (kaynak: ciktilar/karakter/tripo/<ad>-agizsiz[-mobil].glb; yoksa oyundaki dosyadan
//           bir kez kopyalanır. tripo-donustur.mjs ile model yeniden üretilirse o kopyaları sil, sonra bunu çalıştır.)
// Bağımlılıklar C:/agrioyun/node_modules'tan okunur; o depo salt okunur.
import fs from 'node:fs';
import { disler, gozler, dil } from './ana-yuz.mjs';
import { siklastir, mimikler } from './apo-mimik.mjs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Yüz ölçüleri (metre, dinlenme duruşunda model uzayı): x0 ağız ortası, y dudak arası, yarim köşeye uzaklık, onZ bundan geride kesilmez
const OLCU = {
  'ana-erkek': { x0: -0.007, y: 1.586, sarkma: 0.0007, yarim: 0.026, onZ: 0.068, eklem: [-0.007, 1.609, 0.015], ceneAlt: 0.045, boyunZ: [0.042, 0.075], goz: [-7,1649,12,24] },
  'anayaz-erkek': { x0: -0.009, y: 1.5805, sarkma: -0.0019, yarim: 0.026, onZ: 0.043, eklem: [-0.009, 1.604, -0.012], ceneAlt: 0.046, boyunZ: [0.016, 0.05], goz: [-9,1642,11,50] },
  apo: { x0: -0.006, y: 1.5245, sarkma: 0.0036, yarim: 0.035, onZ: 0.085, eklem: [0, 1.548, 0.015], ceneAlt: 0.040, boyunZ: [0.04, 0.078],
    goz: [-9,1597,16,0], aralik: 33, gozyari: 12.7, aciklik: 6.6, altKapak: 3.1, egim: -.13, fark: .65, biyik: true, iris: [.101,.057,.026], disKavis: .0018, kaynak: 'apo.glb' },
  berfin: { x0: -0.004, y: 1.5388, sarkma: -0.0046, yarim: 0.030, onZ: 0.067, eklem: [-0.004, 1.562, 0.015], ceneAlt: 0.048, boyunZ: [0.032, 0.067],
    goz: [-4,1603,17,27], aralik: 33, gozyari: 13.4, aciklik: 9.25, altKapak: 4.15, egim: .095, fark: .15, disDerinlik: 9, disKavis: -.003, iris: [.136,.108,.044], kaynak: 'berfin.glb' },
};
const ad = process.argv[2], O = OLCU[ad];
if (!O) { console.error(`kullanım: <${Object.keys(OLCU).join('|')}>`); process.exit(1); }
const PROJE = 'C:/agrioyun', KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// Berfin henüz karakter menüsünde yok, önizleme kopyası kendi dizininde durur.
const taban = ad === 'berfin' ? path.join(KOK, 'ciktilar/berfin-yuz') : KOK;
const KARAKTER = path.join(taban, 'ornek/modeller/karakter'), YEDEK = path.join(taban, 'ciktilar/karakter/tripo');
const iste = createRequire(pathToFileURL(`${PROJE}/package.json`));
const THREE = await import(pathToFileURL(`${PROJE}/node_modules/three/build/three.module.js`).href);
const { NodeIO } = iste('@gltf-transform/core');
const { ALL_EXTENSIONS } = iste('@gltf-transform/extensions');
const { prune, meshopt } = iste('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder } = iste('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const V3 = THREE.Vector3, M4 = THREE.Matrix4;
const yumusak = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

const cizgiY = (x) => O.y - O.sarkma * Math.min(1.5, ((x - O.x0) / O.yarim) ** 2); // dudak arası, köşelere doğru biraz iner
const kose = (x) => 1 - yumusak(0.5, 1, Math.abs(x - O.x0) / O.yarim);              // ortada 1, ağız köşesinde 0
// çeneye bağlılık (0–1); alt: noktanın kesiğin altında olduğu
function cene(x, y, z, alt) {
  const d = cizgiY(x) - y; if (!alt && d <= 0) return 0;
  const rampa = yumusak(0, 0.036, d), on = yumusak(O.onZ, O.onZ + 0.012, z);
  const t = Math.abs(x-O.x0)/O.yarim;
  const dudak = O.biyik ? kose(x) : (1-yumusak(.12, 1, t));
  const w = lerp(rampa, 1, alt ? dudak * on : 0);
  const boyun = yumusak(O.boyunZ[0], O.boyunZ[1], z); // kulak önünden ve boyundan yüze doğru artar
  return w * boyun * (1 - yumusak(O.ceneAlt * 1.55, O.ceneAlt * 2.3, d));
}

const ucgen = {};
for (const ek of ['', '-mobil']) {
  const hedef = path.join(KARAKTER, `${ad}${ek}.glb`), kaynak = path.join(YEDEK, `${ad}-agizsiz${ek}.glb`);
  if (!fs.existsSync(kaynak)) fs.copyFileSync(hedef, kaynak);
  const doc = await io.read(kaynak), kok = doc.getRoot(), tampon = kok.listBuffers()[0];
  const deri = kok.listSkins()[0], eklem = deri.listJoints();
  if (eklem.some((e) => e.getName() === 'cene')) throw new Error(`${kaynak} zaten ağızlı; ağızsız kopya gerekli`);
  const dugum = kok.listNodes().find((n) => n.getMesh() && n.getSkin()), ilkel = dugum.getMesh().listPrimitives()[0];
  // Bilgisayarda yüz için kaynağın tam çözünürlüklü renk dokusunu koru.
  if (!ek) {
    const asil = path.join(YEDEK, O.kaynak ?? (ad === 'ana-erkek' ? 'ana-karakter.glb' : 'ana-karakter-yaz.glb'));
    if (fs.existsSync(asil)) {
      const belge = await io.read(asil);
      const doku = belge.getRoot().listMaterials()[0].getBaseColorTexture();
      const renk = await iste('sharp')(Buffer.from(doku.getImage())).webp({quality:91}).toBuffer();
      ilkel.getMaterial().getBaseColorTexture().setImage(new Uint8Array(renk));
    }
  }
  const EW = eklem.map((e) => new M4().fromArray(e.getWorldMatrix()));
  const tbm = deri.getInverseBindMatrices(), BM = EW.map((m, i) => new M4().multiplyMatrices(m, new M4().fromArray(tbm.getElement(i, []))));
  const bas = eklem.findIndex((e) => e.getName() === 'head'), ceneNo = eklem.length;

  // köşeler: dinlenme duruşunda metre cinsinden
  const oz = (n) => ilkel.getAttribute(n), n0 = oz('POSITION').getCount(), K = [];
  const m = new M4(), nm = new THREE.Matrix3();
  for (let i = 0; i < n0; i++) {
    const j = oz('JOINTS_0').getElement(i, []), w = oz('WEIGHTS_0').getElement(i, []), top = w.reduce((a, b) => a + b, 0) || 1;
    m.elements.fill(0); for (let k = 0; k < 4; k++) if (w[k] > 0) for (let c = 0; c < 16; c++) m.elements[c] += BM[j[k]].elements[c] * w[k] / top;
    const p = new V3().fromArray(oz('POSITION').getElement(i, [])).applyMatrix4(m), n = new V3().fromArray(oz('NORMAL').getElement(i, [])).applyMatrix3(nm.setFromMatrix4(m)).normalize();
    K.push({ p, n, uv: oz('TEXCOORD_0').getElement(i, []), g: new Map(j.map((e, k) => [e, w[k] / top]).filter(([, x]) => x > 0)), alt: false });
  }
  const ind = ilkel.getIndices(), U = []; for (let i = 0; i < ind.getCount(); i += 3) U.push([ind.getScalar(i), ind.getScalar(i + 1), ind.getScalar(i + 2)]);

  // Dudağın kavisli hareketi için kesimden önce iki tarafta da ortak kenar noktaları üret.
  if (!O.biyik) siklastir(K, U, !!ek, O, true);

  // 1. kesim: ağız önündeki, dudak çizgisini geçen üçgenler
  const f = (v) => v.p.y - cizgiY(v.p.x);
  // kenar kesilir mi: çizgiyi ağız önünde geçiyorsa. Bölgenin sınırında üst ve alt kopyanın ağırlığı aynı (0) olduğundan çatlak kalmaz
  const kenarKes = (a, b) => {
    const A = K[a], B = K[b], fa = f(A), fb = f(B); if (fa >= 0 === fb >= 0) return false;
    const p = A.p.clone().lerp(B.p, fa / (fa - fb));
    return Math.min(A.g.get(bas) ?? 0, B.g.get(bas) ?? 0) > 0.5 && p.z > O.onZ - 0.008 && Math.abs(p.x - O.x0) < O.yarim * 1.2;
  };
  const kesik = new Map(), ara = (a, b) => { // kenar üstündeki kesik noktası: [üst kopya, alt kopya]
    const an = a < b ? `${a}_${b}` : `${b}_${a}`;
    if (!kesik.has(an)) {
      const A = K[a], B = K[b], t = f(A) / (f(A) - f(B)), g = new Map();
      for (const [V, k] of [[A, 1 - t], [B, t]]) for (const [e, w] of V.g) g.set(e, (g.get(e) ?? 0) + w * k);
      const y = () => ({ p: A.p.clone().lerp(B.p, t), n: A.n.clone().lerp(B.n, t).normalize(), uv: [lerp(A.uv[0], B.uv[0], t), lerp(A.uv[1], B.uv[1], t)], g: new Map(g), alt: false });
      // çizgi kavisli: nokta kıl payı altta kalabilir, üst kopya yine üst sayılır
      const u = y(), l = y(); u.ust = true; l.alt = true; K.push(u, l); kesik.set(an, [K.length - 2, K.length - 1]);
    }
    return kesik.get(an);
  };
  const Y = [], parca = []; let bolunen = 0; // parca: kesiğin üçgen içindeki parçaları [nokta, nokta]
  for (const u of U) {
    const s = u.map((i) => f(K[i]) >= 0);
    if (s[0] === s[1] && s[1] === s[2]) { Y.push(u); continue; }
    const tek = s[0] === s[1] ? 2 : s[1] === s[2] ? 0 : 1; // öbür yanda yalnız kalan köşe
    const a = u[tek], b = u[(tek + 1) % 3], c = u[(tek + 2) % 3], kb = kenarKes(a, b), kc = kenarKes(a, c), x = s[tek] ? 0 : 1, y = 1 - x;
    if (!kb && !kc) { Y.push(u); continue; }
    bolunen++;
    if (kb && kc) { const ab = ara(a, b), ac = ara(a, c); parca.push([ab, ac]); Y.push([a, ab[x], ac[x]], [ab[y], b, c], [ab[y], c, ac[y]]); }
    else if (kb) { const ab = ara(a, b); Y.push([a, ab[x], c], [ab[y], b, c]); }
    else { const ac = ara(a, c); Y.push([a, b, ac[x]], [ac[y], b, c]); }
  }
  for (const v of K) if (!v.alt && !v.ust && f(v) < 0 && (v.g.get(bas) ?? 0) > 0.5) v.alt = true;

  // 2. çene ağırlığı (yalnız head payından; boyun payı kalır ki baş dönünce dudaklar kapalı dursun)
  let bagli = 0;
  for (const v of K) {
    const h = v.g.get(bas) ?? 0; if (h < 0.05) continue;
    const w = v.ust ? 0 : cene(v.p.x, v.p.y, v.p.z, v.alt) * h; if (w < 0.004) continue;
    v.g.set(bas, h - w); v.g.set(ceneNo, w); bagli++;
  }

  // 3. ağız içi: kesiğin üst ve alt kenarından içeri uzanan duvarlar ve arkada koyu bir perde. Kenar noktaları kesikle aynı yerde
  // ve aynı ağırlıkta olduğu için dudakla arasında boşluk kalmaz
  const KOYU = [0.010, 0.003, 0.003], ET = [0.16, 0.040, 0.034], DIL = [0.24, 0.065, 0.055];
  const IK = [], IU = [], onbellek = new Map();
  const nokta = (p, renk, g, n) => { IK.push({ p, renk, g, n }); return IK.length - 1; };
  const kesit = (no) => { // [ön, orta, arka] sırası; no: K dizisindeki kesik noktası
    if (!onbellek.has(no)) {
      const v = K[no], y = v.ust ? 1 : -1, ic = (dz, dy, k) => [O.x0 + (v.p.x - O.x0) * k, v.p.y + dy * y * kose(v.p.x), v.p.z - dz], n = v.ust ? [0, -1, 0] : [0, 0.95, 0.3];
      onbellek.set(no, [nokta(v.p.toArray(), ET, v.g, n), nokta(ic(0.007, 0.002, 0.95), v.ust ? ET : DIL, v.g, n), nokta(ic(0.022, 0.004, 0.8), KOYU, v.g, [0, 0, 1])]);
    }
    return onbellek.get(no);
  };
  for (const [a, b] of parca) {
    const dort = (p, q, r, t) => IU.push([p, q, r], [q, t, r]);
    for (const x of [0, 1]) { const A = kesit(a[x]), B = kesit(b[x]); dort(A[0], B[0], A[1], B[1]); dort(A[1], B[1], A[2], B[2]); }
    dort(kesit(a[0])[2], kesit(b[0])[2], kesit(a[1])[2], kesit(b[1])[2]);
  }
  // Bıyığı kesmeden dudak uçlarını yanak ve ağız içiyle birlikte kaldır. Dişler sabit kalır.
  if (ad === 'apo') {
    const kivrim = (x, y, z) => {
      const t = Math.abs(x - O.x0) / O.yarim;
      return 0.0056 * yumusak(0.42, 1.07, t) * (1 - yumusak(1.07, 1.65, t))
        * (1 - yumusak(0.003, 0.024, Math.abs(y - cizgiY(x)))) * yumusak(0.066, 0.097, z);
    };
    for (const { p } of K) p.y += kivrim(p.x, p.y, p.z);
    for (const { p } of IK) p[1] += kivrim(...p);
  }
  // üst dişler: dudağın ardında, uçlara doğru içe kıvrılan sıra; her dişin ortası açık, kenarı koyu
  const kes = [...kesik.values()].map(([u]) => K[u]);
  const enYakin = (x) => kes.filter((v) => v.p.z > O.onZ + 0.012).sort((a, b) => Math.abs(a.p.x - x) - Math.abs(b.p.x - x))[0];
  const zTepe = Math.max(...[...parca.flat()].map(([u]) => K[u]).filter((v) => Math.abs(v.p.x - O.x0) < 0.008).map((v) => v.p.z));
  dil(O, zTepe, bas, ceneNo, nokta, IU);
  const ilkDis = IK.length;
  disler(O, zTepe, enYakin(O.x0).g, nokta, IU);
  for (let i=ilkDis; i<IK.length; i++) IK[i].sabit = true;
  gozler(K, Y, O, bas, IK, IU, nokta, !!ek);

  // Göz sıraları önden bakıldığında zaten saat yönünün tersine dizilidir.
  // Kapağın eğimini izleyerek bunları ters çevirmek iriste koyu üçgenler bırakır.
  for (const u of IU) {
    if (IK[u[0]].goz) continue;
    const [A, B, C] = u.map((i) => new V3(...IK[i].p)), n = B.sub(A).cross(C.sub(A)), t = new V3(); for (const i of u) t.add(new V3(...IK[i].n));
    if (n.dot(t) < 0) u.reverse();
  }

  // ---------- belgeye yaz ----------
  const er = (tip, dizi) => doc.createAccessor().setType(tip).setArray(dizi).setBuffer(tampon);
  const agirlikYaz = (gler) => {
    const J = new Uint8Array(gler.length * 4), W = new Float32Array(gler.length * 4);
    gler.forEach((g, i) => { const s = [...g].filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).slice(0, 4), t = s.reduce((a, [, w]) => a + w, 0) || 1; s.forEach(([e, w], k) => { J[i * 4 + k] = e; W[i * 4 + k] = w / t; }); });
    return [er('VEC4', J), er('VEC4', W)];
  };
  siklastir(K, Y, !!ek, O);
  const [J, W] = agirlikYaz(K.map((v) => v.g));
  ilkel.setAttribute('POSITION', er('VEC3', new Float32Array(K.flatMap((v) => v.p.toArray())))).setAttribute('NORMAL', er('VEC3', new Float32Array(K.flatMap((v) => v.n.toArray()))))
    .setAttribute('TEXCOORD_0', er('VEC2', new Float32Array(K.flatMap((v) => v.uv)))).setAttribute('JOINTS_0', J).setAttribute('WEIGHTS_0', W).setIndices(er('SCALAR', new Uint32Array(Y.flat())));
  const [iJ, iW] = agirlikYaz(IK.map((v) => v.g));
  const malz = doc.createMaterial('agiz').setBaseColorFactor([1, 1, 1, 1]).setRoughnessFactor(0.55).setMetallicFactor(0).setDoubleSided(true);
  const ic = doc.createPrimitive().setMaterial(malz).setAttribute('POSITION', er('VEC3', new Float32Array(IK.flatMap((v) => v.p)))).setAttribute('NORMAL', er('VEC3', new Float32Array(IK.flatMap((v) => v.n))))
    .setAttribute('COLOR_0', er('VEC3', new Float32Array(IK.flatMap((v) => v.renk)))).setAttribute('JOINTS_0', iJ).setAttribute('WEIGHTS_0', iW).setIndices(er('SCALAR', new Uint16Array(IU.flat())));
  const ust = dugum.getParentNode(), icDugum = doc.createNode('agiz').setMesh(doc.createMesh('agiz').addPrimitive(ic)).setSkin(deri);
  if (ust) ust.addChild(icDugum); else kok.listScenes()[0].addChild(icDugum);
  const ceneW = new M4().makeTranslation(...O.eklem), yerel = EW[bas].clone().invert().multiply(ceneW), p = new V3(), q = new THREE.Quaternion(), s = new V3();
  yerel.decompose(p, q, s);
  const kemik = doc.createNode('cene').setTranslation(p.toArray()).setRotation(q.toArray()); eklem[bas].addChild(kemik); deri.addJoint(kemik);
  deri.setInverseBindMatrices(er('MAT4', new Float32Array([...EW, ceneW].flatMap((x) => x.clone().invert().toArray()))));
  mimikler(doc, er, dugum.getMesh(), ilkel, K, O);
  mimikler(doc, er, icDugum.getMesh(), ic, IK, O);
  await doc.transform(prune(), meshopt({ encoder: MeshoptEncoder }));
  await io.write(hedef, doc);
  ucgen[ek ? 'mobil' : 'pc'] = Y.length + IU.length;
  console.log(`${path.basename(hedef)}: ${bolunen} üçgen bölündü, ${kesik.size} kesik noktası, ${bagli} köşe çeneye bağlı, yüz ayrıntısı ${IU.length} üçgen; ${U.length} → ${Y.length + IU.length} üçgen, ${Math.round(fs.statSync(kaynak).size / 1024)} → ${Math.round(fs.statSync(hedef).size / 1024)} KB`);
}
const jy = path.join(KARAKTER, `${ad}.json`), bilgi = JSON.parse(fs.readFileSync(jy, 'utf8'));
bilgi.agiz = { kemik: 'cene', not: 'araclar/agiz-ekle.mjs: x ekseninde + açı ağzı açar (konuşurken en çok ~9°)' };
bilgi.cizim = { pc: 2, mobil: 2 }; bilgi.ucgen = ucgen;
fs.writeFileSync(jy, `${JSON.stringify(bilgi, null, 2)}\n`);
