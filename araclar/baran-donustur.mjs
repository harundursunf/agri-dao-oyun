// Kodla üretilen Baran GLB'sini (araclar/baran/; 53 eklem, adları oyunla aynı) oyunun karakter GLB'sine çevirir; Blender gerekmez.
// Yöntem rocketbox-donustur.mjs ile aynı: gövde oyunun şimdiki iskeletine bağlanır. Yeni iskelet = oyunun kemik adları,
// sıradüzeni ve dinlenme dönüşleri + modelin eklem yerleri. Böylece oyunun klipleri (yerel dönüşler) ve kemik adına bağlı
// bütün ayarlar (yürüme, oturma, araç, motor) olduğu gibi çalışır. Adımlar:
//   1. Modelin kolları, elleri, parmakları ve bacakları oyun iskeletinin dinlenme yönlerine çevrilir (kendi ağırlıklarıyla);
//      ayak tabanı modeldeki yönünü korur. Omurga, köprücük, boyun ve baş çevrilmez.
//   2. Tabanlar sıfıra, bilekler oyunun bileklerinin üstüne. Ölçek 1 (BOY=1.76 verilirse saçsız boy ona eşitlenir).
//   3. Köşeler ve normaller bu duruşta pişirilir (morf farkları da döndürülür); eklem sıraları oyununkine çevrilir.
//   4. Klipler oyun GLB'sinden alınır: dönüşler aynen; yalnız pelvis ötelemesi kalır, dinlenmeden sapması bacak oranıyla çarpılır.
// Kullanım: node araclar/baran-donustur.mjs <kaynak.glb> [çıktı klasörü] [çıktı adı]
//   örn.:   node araclar/baran-donustur.mjs ciktilar/baran/Baran.glb ciktilar/baran-prova baran-prova-erkek
//   TELEFON=1 eldeki telefonu bırakır (varsayılan: atılır; direksiyonda ve otururken elde kalmasın).
// Çıktı sıkıştırılmaz (deneme içindir). Bağımlılıklar C:/agrioyun/node_modules'tan okunur; o depo salt okunur.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [kaynakYol, cikisKlasor = 'ciktilar/baran-prova', ciktiAd = 'baran-prova-erkek'] = process.argv.slice(2);
if (!kaynakYol) { console.error('kullanım: <kaynak.glb> [çıktı klasörü] [çıktı adı]'); process.exit(1); }
const PROJE = 'C:/agrioyun';
const KARAKTER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../ornek/modeller/karakter');

const iste = createRequire(pathToFileURL(`${PROJE}/package.json`));
const THREE = await import(pathToFileURL(`${PROJE}/node_modules/three/build/three.module.js`).href);
const { NodeIO } = iste('@gltf-transform/core');
const { ALL_EXTENSIONS } = iste('@gltf-transform/extensions');
const { prune } = iste('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder } = iste('meshoptimizer');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4;
const derece = (r) => +(r * 180 / Math.PI).toFixed(1);

// ---------- oyunun iskeleti ----------
const oyun = await io.read(path.join(KARAKTER, 'makehuman-erkek.glb'));
const oKok = oyun.getRoot(), oEklem = oKok.listSkins()[0].listJoints();
const oAd = oEklem.map((n) => n.getName());
const oW = new Map(oEklem.map((n) => [n.getName(), new M4().fromArray(n.getWorldMatrix())]));
const oP = (ad) => new V3().setFromMatrixPosition(oW.get(ad));
const oQ = (ad) => { const p = new V3(), q = new Q4(), s = new V3(); oW.get(ad).decompose(p, q, s); return q; };
const oUst = new Map(oEklem.map((n) => [n.getName(), n.getParentNode()?.getName() ?? null]));
const oIskelet = oEklem[0].getParentNode(); // 'iskelet' düğümü (Root'un üstü)

// ---------- model ----------
const doc = await io.read(kaynakYol);
const kok = doc.getRoot(), sahne = kok.listScenes()[0];
if (kok.listSkins().length !== 1) throw new Error(`tek deri bekleniyordu, ${kok.listSkins().length} var`);
const eskiDeri = kok.listSkins()[0], eskiEklem = eskiDeri.listJoints();
const mAd = eskiEklem.map((n) => n.getName());
const eksik = oAd.filter((a) => !mAd.includes(a)), fazla = mAd.filter((a) => !oAd.includes(a));
if (eksik.length || fazla.length) throw new Error(`eklem adları uyuşmuyor. Eksik: ${eksik.join(' ') || '-'}; fazla: ${fazla.join(' ') || '-'}`);

// modelin iskeleti three nesneleri olarak (çevirmek için)
const tum = new Map(), sarmal = new THREE.Object3D();
for (const n of kok.listNodes()) {
  const o = new THREE.Object3D(); o.name = n.getName();
  o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale());
  tum.set(n, o);
}
for (const n of kok.listNodes()) (tum.get(n.getParentNode()) ?? sarmal).add(tum.get(n));
sarmal.updateMatrixWorld(true);
const rb = new Map(eskiEklem.map((n) => [n.getName(), tum.get(n)]));
const rP = (ad) => rb.get(ad).getWorldPosition(new V3());
const tbmEski = eskiDeri.getInverseBindMatrices();
const baglama = eskiEklem.map((n, i) => (tbmEski ? new M4().fromArray(tbmEski.getElement(i, [])) : new M4().copy(tum.get(n).matrixWorld).invert()));
// bağlama pozu dinlenme pozuyla aynı mı (değilse köşeler dinlenmede zaten kaymış demektir)
let baglamaSapma = 0;
eskiEklem.forEach((n, i) => { const m = new M4().multiplyMatrices(tum.get(n).matrixWorld, baglama[i]).elements; for (let k = 0; k < 16; k++) baglamaSapma = Math.max(baglamaSapma, Math.abs(m[k] - (k % 5 === 0 ? 1 : 0))); });

// yön ve taraf: ikisi de +Z'ye bakmalı, sol kol aynı yanda olmalı
const one = (P) => Math.sign(P('ball_l').z - P('foot_l').z);
if (one(oP) !== one(rP)) throw new Error('model +Z yönüne bakmıyor');
if (Math.sign(oP('upperarm_l').x) !== Math.sign(rP('upperarm_l').x)) throw new Error('sol/sağ uyuşmuyor');

const olcuAl = () => ({
  kol: +(rP('upperarm_l').distanceTo(rP('lowerarm_l')) + rP('lowerarm_l').distanceTo(rP('hand_l'))).toFixed(3),
  bacak: +(rP('thigh_l').distanceTo(rP('calf_l')) + rP('calf_l').distanceTo(rP('foot_l'))).toFixed(3),
  omuz: +rP('upperarm_l').distanceTo(rP('upperarm_r')).toFixed(3), kalca: +rP('thigh_l').distanceTo(rP('thigh_r')).toFixed(3),
  bilekFarkZ: +(rP('foot_l').z - rP('foot_r').z).toFixed(3), ayakDisa: [derece(Math.atan2(rP('ball_l').x - rP('foot_l').x, rP('ball_l').z - rP('foot_l').z)), derece(Math.atan2(-(rP('ball_r').x - rP('foot_r').x), rP('ball_r').z - rP('foot_r').z))],
});
const kaynakOlcu = olcuAl();

// ---------- 1. uzuvları oyunun dinlenme yönlerine çevir ----------
function dunyadaDondur(kemik, q) {
  const ust = kemik.parent.getWorldQuaternion(new Q4()), kendi = kemik.getWorldQuaternion(new Q4());
  kemik.quaternion.copy(ust.invert().multiply(q.clone().multiply(kendi)));
  kemik.updateMatrixWorld(true);
}
const hizaAcilari = {};
for (const y of ['l', 'r']) {
  const ayakQ = rb.get(`foot_${y}`).getWorldQuaternion(new Q4());
  const sira = [[`upperarm_${y}`, `lowerarm_${y}`], [`lowerarm_${y}`, `hand_${y}`], [`hand_${y}`, `middle_01_${y}`, `index_01_${y}`, `pinky_01_${y}`]];
  for (const p of ['thumb', 'index', 'middle', 'ring', 'pinky']) sira.push([`${p}_01_${y}`, `${p}_02_${y}`], [`${p}_02_${y}`, `${p}_03_${y}`]);
  sira.push([`thigh_${y}`, `calf_${y}`], [`calf_${y}`, `foot_${y}`]);
  for (const [b, c, i, p] of sira) {
    const dG = oP(c).sub(oP(b)).normalize(), dR = rP(c).sub(rP(b)).normalize();
    hizaAcilari[b] = derece(dR.angleTo(dG));
    dunyadaDondur(rb.get(b), new Q4().setFromUnitVectors(dR, dG));
    if (i) { // el: avuç düzlemi de eşlensin (işaret → serçe doğrultusu, eksen çevresinde)
      const duz = (v) => v.addScaledVector(dG, -v.dot(dG)).normalize();
      const aG = duz(oP(p).sub(oP(i))), aR = duz(rP(p).sub(rP(i)));
      const aci = Math.atan2(dG.dot(new V3().crossVectors(aR, aG)), aR.dot(aG));
      hizaAcilari[`${b}~avuç`] = derece(aci);
      dunyadaDondur(rb.get(b), new Q4().setFromAxisAngle(dG, aci));
    }
  }
  // ayak: taban modeldeki gibi yere düz kalsın (bacak çevrilirken ayak da dönmüştü)
  const ayak = rb.get(`foot_${y}`), simdi = ayak.getWorldQuaternion(new Q4());
  hizaAcilari[`foot_${y}~geri`] = derece(simdi.angleTo(ayakQ));
  dunyadaDondur(ayak, ayakQ.clone().multiply(simdi.invert()));
}

// ---------- 2. köşeleri bu duruşta hesapla, ölç, yerleştir ----------
const eskiSira = new Map(oAd.map((a, i) => [a, i]));
const esle = mAd.map((a) => eskiSira.get(a)); // model eklem sırası → oyun eklem sırası
const agDugumleri = kok.listNodes().filter((n) => n.getMesh());
const TELEFON = process.env.TELEFON === '1';
// oyundaki adlar: glb-surucu.js 'sac' ve 'gozler' adlı ağları kabin görünümünde gizler
const AD = [[/sa[çc]/i, 'sac'], [/g[öo]zler/i, 'gozler'], [/kapak/i, 'goz_kapak'], [/y[üu]z/i, 'yuz'], [/eller|boyun/i, 'el_boyun'], [/^ten$/i, 'ten'], [/kuma[şs]|deri|pamuk|indigo|fermuar/i, 'giysi'], [/saat|aksesuar/i, 'saat'], [/ayakkab|spor/i, 'ayakkabi'], [/telefon/i, 'telefon']];
const oyunAdi = (ad, kullanilan) => { let a = AD.find(([d]) => d.test(ad))?.[1] ?? ad.toLowerCase().replace(/[^a-z0-9]+/g, '_'); const t = a; for (let i = 2; kullanilan.has(a); i++) a = `${t}_${i}`; kullanilan.add(a); return a; };

function deriMatrisleri() {
  sarmal.updateMatrixWorld(true);
  return eskiEklem.map((n, i) => new M4().multiplyMatrices(tum.get(n).matrixWorld, baglama[i]).elements);
}
// Bir ilkelin köşelerini güncel duruşa taşır. yaz=false ise yalnız kutu ölçülür.
function pisir(ilkel, M, yaz, kutu) {
  const kon = ilkel.getAttribute('POSITION'), nor = ilkel.getAttribute('NORMAL');
  const J = ilkel.getAttribute('JOINTS_0').getArray(), Wt = ilkel.getAttribute('WEIGHTS_0'), W = Wt.getArray();
  const P = kon.getArray(), N = nor?.getArray(), n = kon.getCount();
  const wOlcek = Wt.getNormalized() ? 1 / (W instanceof Uint8Array ? 255 : 65535) : 1;
  const hedefler = ilkel.listTargets().map((t) => ({ p: t.getAttribute('POSITION')?.getArray(), n: t.getAttribute('NORMAL')?.getArray() }));
  const yP = new Float32Array(P.length), yN = N ? new Float32Array(N.length) : null;
  const m = new Float64Array(12);
  for (let i = 0; i < n; i++) {
    m.fill(0);
    let top = 0;
    for (let k = 0; k < 4; k++) top += W[i * 4 + k] * wOlcek;
    for (let k = 0; k < 4; k++) {
      const w = W[i * 4 + k] * wOlcek / (top || 1); if (!w) continue;
      const e = M[J[i * 4 + k]];
      m[0] += e[0] * w; m[1] += e[1] * w; m[2] += e[2] * w; m[3] += e[4] * w; m[4] += e[5] * w; m[5] += e[6] * w;
      m[6] += e[8] * w; m[7] += e[9] * w; m[8] += e[10] * w; m[9] += e[12] * w; m[10] += e[13] * w; m[11] += e[14] * w;
    }
    const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2];
    const X = m[0] * x + m[3] * y + m[6] * z + m[9], Y = m[1] * x + m[4] * y + m[7] * z + m[10], Z = m[2] * x + m[5] * y + m[8] * z + m[11];
    kutu.min.x = Math.min(kutu.min.x, X); kutu.min.y = Math.min(kutu.min.y, Y); kutu.min.z = Math.min(kutu.min.z, Z);
    kutu.max.x = Math.max(kutu.max.x, X); kutu.max.y = Math.max(kutu.max.y, Y); kutu.max.z = Math.max(kutu.max.z, Z);
    if (!yaz) continue;
    yP[i * 3] = X; yP[i * 3 + 1] = Y; yP[i * 3 + 2] = Z;
    const dondur = (D, hedef, birim) => {
      const a = D[i * 3], b = D[i * 3 + 1], c = D[i * 3 + 2];
      let u = m[0] * a + m[3] * b + m[6] * c, v = m[1] * a + m[4] * b + m[7] * c, w = m[2] * a + m[5] * b + m[8] * c;
      if (birim) { const l = Math.hypot(u, v, w) || 1; u /= l; v /= l; w /= l; }
      hedef[i * 3] = u; hedef[i * 3 + 1] = v; hedef[i * 3 + 2] = w;
    };
    if (N) dondur(N, yN, true);
    for (const h of hedefler) { if (h.p) dondur(h.p, h.p, false); if (h.n) dondur(h.n, h.n, false); }
  }
  if (!yaz) return;
  kon.setArray(yP); if (nor) nor.setArray(yN);
  for (const t of ilkel.listTargets()) for (const ad of ['POSITION', 'NORMAL']) { const a = t.getAttribute(ad); if (a) a.setArray(a.getArray()); }
}
const bosKutu = () => ({ min: new V3(Infinity, Infinity, Infinity), max: new V3(-Infinity, -Infinity, -Infinity) });
function olc() {
  const M = deriMatrisleri(), hepsi = bosKutu(), sacsiz = bosKutu();
  for (const d of agDugumleri) for (const il of d.getMesh().listPrimitives()) { pisir(il, M, false, hepsi); if (!/sa[çc]/i.test(d.getName())) pisir(il, M, false, sacsiz); }
  return { hepsi, sacsiz };
}
let o1 = olc();
const eski = JSON.parse(fs.readFileSync(path.join(KARAKTER, 'makehuman-erkek.json'), 'utf8'));
const olcek = process.env.BOY ? Number(process.env.BOY) / (o1.sacsiz.max.y - o1.sacsiz.min.y) : 1;
sarmal.scale.setScalar(olcek); sarmal.updateMatrixWorld(true);
o1 = olc();
const bilek = (P) => P('foot_l').add(P('foot_r')).multiplyScalar(0.5);
const bO = bilek(oP), bR = bilek(rP);
sarmal.position.add(new V3(bO.x - bR.x, -o1.hepsi.min.y, bO.z - bR.z)); sarmal.updateMatrixWorld(true);
const bacak = (P) => P('thigh_l').distanceTo(P('calf_l')) + P('calf_l').distanceTo(P('foot_l'));
const bacakOran = bacak(rP) / bacak(oP);

// ---------- 3. pişir, ağırlıkları say ----------
const M = deriMatrisleri(), son = bosKutu(), sonSacsiz = bosKutu();
const ucgen = {}, agBilgi = {}, kullanilan = new Set();
for (const d of [...agDugumleri]) {
  const ad = oyunAdi(d.getName(), kullanilan);
  if (ad.startsWith('telefon') && !TELEFON) { d.getMesh().dispose(); d.dispose(); agDugumleri.splice(agDugumleri.indexOf(d), 1); continue; }
  let ucg = 0, kose = 0, enCok = 0; const kemikW = new Map();
  for (const il of d.getMesh().listPrimitives()) {
    pisir(il, M, true, son);
    const J = il.getAttribute('JOINTS_0'), W = il.getAttribute('WEIGHTS_0').getArray(), eskiJ = J.getArray(), yJ = new Uint8Array(eskiJ.length);
    for (let i = 0; i < eskiJ.length; i++) yJ[i] = W[i] > 0 ? esle[eskiJ[i]] : 0;
    for (let i = 0; i < eskiJ.length / 4; i++) { let s = 0; for (let k = 0; k < 4; k++) if (W[i * 4 + k] > 0) { s++; const a = oAd[yJ[i * 4 + k]]; kemikW.set(a, (kemikW.get(a) ?? 0) + W[i * 4 + k]); } enCok = Math.max(enCok, s); }
    J.setArray(yJ);
    ucg += (il.getIndices() ? il.getIndices().getCount() : il.getAttribute('POSITION').getCount()) / 3; kose += il.getAttribute('POSITION').getCount();
  }
  d.setName(ad); d.getMesh().setName(ad);
  ucgen[ad] = ucg;
  const sirali = [...kemikW].sort((a, b) => b[1] - a[1]);
  agBilgi[ad] = { ucgen: ucg, kose, enCokKemik: enCok, kemikler: sirali.slice(0, 6).map(([a, w]) => `${a} %${Math.round(w / kose * 100)}`).join(', ') + (sirali.length > 6 ? ` … (${sirali.length} kemik)` : '') };
}
{ const k = bosKutu(); for (const d of agDugumleri) if (d.getName() !== 'sac') for (const il of d.getMesh().listPrimitives()) { const p = il.getAttribute('POSITION').getArray(); for (let i = 1; i < p.length; i += 3) { k.min.y = Math.min(k.min.y, p[i]); k.max.y = Math.max(k.max.y, p[i]); } } sonSacsiz.min.y = k.min.y; sonSacsiz.max.y = k.max.y; }

// ---------- yeni iskelet ----------
const yW = new Map();
yW.set('Root', oW.get('Root').clone());
for (const ad of oAd) if (ad !== 'Root') yW.set(ad, new M4().compose(rP(ad), oQ(ad), new V3(1, 1, 1)));
const iskeletW = new M4().fromArray(oIskelet.getWorldMatrix());
const yerelM = (ad) => new M4().copy(yW.has(oUst.get(ad)) ? yW.get(oUst.get(ad)) : iskeletW).invert().multiply(yW.get(ad));

for (const an of kok.listAnimations()) an.dispose();
eskiDeri.dispose();
for (const n of eskiEklem) n.dispose();
const tampon = kok.listBuffers()[0];
const iskelet = doc.createNode(oIskelet.getName()).setTranslation(oIskelet.getTranslation()).setRotation(oIskelet.getRotation()).setScale(oIskelet.getScale());
sahne.addChild(iskelet);
const dugum = new Map();
for (const ad of oAd) {
  const p = new V3(), q = new Q4(), s = new V3();
  yerelM(ad).decompose(p, q, s);
  dugum.set(ad, doc.createNode(ad).setTranslation(p.toArray()).setRotation(q.toArray()));
}
for (const ad of oAd) (dugum.get(oUst.get(ad)) ?? iskelet).addChild(dugum.get(ad));
const tbm = new Float32Array(oAd.length * 16);
oAd.forEach((ad, i) => tbm.set(new M4().copy(yW.get(ad)).invert().toArray(), i * 16));
const deri = doc.createSkin('iskelet').setSkeleton(dugum.get('Root')).setInverseBindMatrices(doc.createAccessor('tbm').setType('MAT4').setArray(tbm).setBuffer(tampon));
for (const ad of oAd) deri.addJoint(dugum.get(ad));
for (const d of agDugumleri) { sahne.removeChild(d); d.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]).setSkin(deri); iskelet.addChild(d); }

// klipler: dönüşler aynen; pelvis ötelemesine dinlenme farkı eklenir; öbür ötelemeler ve ölçekler atılır
const yerelKonum = (Mh, ad, ust) => new V3().setFromMatrixPosition(new M4().copy(ust).invert().multiply(Mh.get(ad)));
const pE = yerelKonum(oW, 'pelvis', oW.get('Root')).toArray(), pY = yerelKonum(yW, 'pelvis', yW.get('Root')).toArray();
const oku = (er) => { const n = er.getCount(), b = er.getElementSize(), d = new Float32Array(n * b), g = []; for (let i = 0; i < n; i++) { er.getElement(i, g); d.set(g, i * b); } return d; };
for (const an of oKok.listAnimations()) {
  const yeni = doc.createAnimation(an.getName());
  for (const kanal of an.listChannels()) {
    const hedef = kanal.getTargetNode()?.getName(), yol = kanal.getTargetPath(), or = kanal.getSampler();
    if (!dugum.has(hedef) || yol === 'scale' || (yol === 'translation' && hedef !== 'pelvis')) continue;
    const cikis = oku(or.getOutput());
    if (yol === 'translation') {
      const kubik = or.getInterpolation() === 'CUBICSPLINE';
      for (let i = 0; i < cikis.length / 3; i++) for (let c = 0; c < 3; c++) cikis[i * 3 + c] = !kubik || i % 3 === 1 ? pY[c] + (cikis[i * 3 + c] - pE[c]) * bacakOran : cikis[i * 3 + c] * bacakOran;
    }
    const ornek = doc.createAnimationSampler().setInterpolation(or.getInterpolation())
      .setInput(doc.createAccessor().setType('SCALAR').setArray(oku(or.getInput())).setBuffer(tampon))
      .setOutput(doc.createAccessor().setType(yol === 'rotation' ? 'VEC4' : 'VEC3').setArray(cikis).setBuffer(tampon));
    yeni.addSampler(ornek).addChannel(doc.createAnimationChannel().setTargetNode(dugum.get(hedef)).setTargetPath(yol).setSampler(ornek));
  }
}

await doc.transform(prune());
fs.mkdirSync(cikisKlasor, { recursive: true });
const glbYol = path.join(cikisKlasor, `${ciktiAd}.glb`);
await io.write(glbYol, doc);

// ---------- bilgi dosyası ----------
const dPelvis = new V3().setFromMatrixPosition(yW.get('pelvis')).y - oP('pelvis').y;
const toplamUcgen = Object.values(ucgen).reduce((a, b) => a + b, 0);
const boy = son.max.y - son.min.y, boySacsiz = sonSacsiz.max.y - sonSacsiz.min.y;
const bilgi = {
  ...eski,
  ad: ciktiAd,
  kaynak: `${kaynakYol.replace(/\\/g, '/')} (araclar/baran/ ile kodla üretildi); araclar/baran-donustur.mjs ile oyunun iskeletine bağlandı`,
  boy_m: +boy.toFixed(3),
  ucgen: { pc: toplamUcgen, mobil: toplamUcgen },
  cizim: { pc: Object.keys(ucgen).length, mobil: Object.keys(ucgen).length },
  lisans: 'Gövde ve dokular bu projede kodla üretildi; animasyonlar Quaternius Universal Animation Library CC0 (LISANSLAR.md)',
  adim_hizi_m_sn: Object.fromEntries(Object.entries(eski.adim_hizi_m_sn).map(([k, v]) => [k, +(v * bacakOran).toFixed(3)])),
  yuruyus: { ...eski.yuruyus, kalca_dinlenme_m: +(eski.yuruyus.kalca_dinlenme_m + dPelvis).toFixed(3), klipler: { kos: { ...eski.yuruyus.klipler.kos,
    basis_boyu_m: +(eski.yuruyus.klipler.kos.basis_boyu_m * bacakOran).toFixed(3),
    kalca_ort_m: +(eski.yuruyus.kalca_dinlenme_m + dPelvis - (eski.yuruyus.kalca_dinlenme_m - eski.yuruyus.klipler.kos.kalca_ort_m) * bacakOran).toFixed(3) } } },
};
fs.writeFileSync(path.join(cikisKlasor, `${ciktiAd}.json`), `${JSON.stringify(bilgi, null, 2)}\n`);

const buyuk = Object.entries(hizaAcilari).filter(([, a]) => Math.abs(a) > 12).map(([k, a]) => `${k} ${a}°`);
console.log(JSON.stringify({
  olcek: +olcek.toFixed(4), boy_m: bilgi.boy_m, boySacsiz_m: +boySacsiz.toFixed(3), bacakOran: +bacakOran.toFixed(3), pelvisFarkY_m: +dPelvis.toFixed(3),
  baglamaSapma: +baglamaSapma.toFixed(5), kaynakOlcu, oyunOlcu: { kol: +(oP('upperarm_l').distanceTo(oP('lowerarm_l')) + oP('lowerarm_l').distanceTo(oP('hand_l'))).toFixed(3), bacak: +bacak(oP).toFixed(3), omuz: +oP('upperarm_l').distanceTo(oP('upperarm_r')).toFixed(3), kalca: +oP('thigh_l').distanceTo(oP('thigh_r')).toFixed(3) },
  hiza: { kol: [hizaAcilari.upperarm_l, hizaAcilari.lowerarm_l, hizaAcilari.upperarm_r, hizaAcilari.lowerarm_r], bacak: [hizaAcilari.thigh_l, hizaAcilari.calf_l, hizaAcilari.thigh_r, hizaAcilari.calf_r], el: [hizaAcilari.hand_l, hizaAcilari['hand_l~avuç'], hizaAcilari.hand_r, hizaAcilari['hand_r~avuç']], ayakGeri: [hizaAcilari['foot_l~geri'], hizaAcilari['foot_r~geri']], buyukler: buyuk },
  aglar: agBilgi, toplamUcgen, klip: oKok.listAnimations().map((a) => a.getName()), glb_kb: Math.round(fs.statSync(glbYol).size / 1024),
}, null, 1));
