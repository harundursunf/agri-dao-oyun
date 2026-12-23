// Tripo'dan gelen (Mixamo iskeletli, animasyonsuz) GLB karakteri oyunun karakter GLB'sine çevirir; Blender gerekmez.
// Yöntem araclar/rocketbox-donustur.mjs ile aynı: gövde oyunun şimdiki iskeletine bağlanır. Yeni iskelet = oyunun kemik adları,
// sıradüzeni ve dinlenme dönüşleri + modelin eklem yerleri. Böylece oyunun klipleri ve kemik adına bağlı bütün ayarlar
// (yürüme, oturma, araç, motor, kabin kesmesi) olduğu gibi çalışır. Adımlar:
//   1. Kollar, eller, parmaklar ve bacaklar oyun iskeletinin dinlenme yönlerine çevrilir (Tripo A duruşunda gelir).
//   2. Boy oyundaki adamın boyuna eşitlenir, tabanlar sıfıra, bilekler oyunun bileklerinin üstüne; bacak boyu oranı kliplere
//      ve adım ölçülerine uygulanır.
//   3. Köşeler bu duruşta pişirilir; ağırlıklar oyun kemiklerine aktarılır (parmak uçları, baş tepesi, ayak ucu → üstteki kemik).
//   4. Klipler makehuman-erkek.glb'den: dönüşler aynen, pelvis ötelemesi bacak oranıyla.
//   5. Telefon sürümü (<çıktı>-mobil.glb): ağ meshoptimizer ile seyreltilir, dokular küçülür.
// Kullanım: node araclar/tripo-donustur.mjs <kaynak.glb> <çıktı adı>
//   örn.:   node araclar/tripo-donustur.mjs ciktilar/karakter/tripo/ana-karakter.glb ana-erkek
// Ortam: DOKU (bilgisayar doku boyu, 1024), MRENK (telefonda renk dokusu, 1024), MDOKU (telefonda normal ve pürüzlülük, 512),
//        MOBIL_ORAN (telefonda kalan üçgen oranı, 0.5)
// Bağımlılıklar C:/agrioyun/node_modules'tan okunur (three, gltf-transform, meshoptimizer, sharp); o depo salt okunur.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [kaynakYol, ciktiAd] = process.argv.slice(2);
if (!ciktiAd) { console.error('kullanım: <kaynak.glb> <çıktı adı>'); process.exit(1); }
const PROJE = 'C:/agrioyun';
const KARAKTER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../ornek/modeller/karakter');
const DOKU_BOYU = Number(process.env.DOKU ?? 1024), MOBIL_DOKU = Number(process.env.MDOKU ?? 512), MOBIL_RENK = Number(process.env.MRENK ?? 1024);
const MOBIL_ORAN = Number(process.env.MOBIL_ORAN ?? 0.5);

const iste = createRequire(pathToFileURL(`${PROJE}/package.json`));
const THREE = await import(pathToFileURL(`${PROJE}/node_modules/three/build/three.module.js`).href);
const { Document, NodeIO } = iste('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTTextureWebP } = iste('@gltf-transform/extensions');
const { weld, dedup, prune, meshopt, simplify } = iste('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = iste('meshoptimizer');
const sharp = iste('sharp');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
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

// ---------- kemik eşlemesi: oyun adı → Mixamo adı ----------
const ESLE = { pelvis: 'Hips', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', head: 'Head' };
for (const [y, Y] of [['l', 'Left'], ['r', 'Right']]) {
  for (const [o, r] of [['clavicle', 'Shoulder'], ['upperarm', 'Arm'], ['lowerarm', 'ForeArm'], ['hand', 'Hand'], ['thigh', 'UpLeg'], ['calf', 'Leg'], ['foot', 'Foot'], ['ball', 'ToeBase']]) ESLE[`${o}_${y}`] = `${Y}${r}`;
  for (const [p, r] of [['thumb', 'Thumb'], ['index', 'Index'], ['middle', 'Middle'], ['ring', 'Ring'], ['pinky', 'Pinky']]) {
    for (const n of [1, 2, 3]) ESLE[`${p}_0${n}_${y}`] = `${Y}Hand${r}${n}`;
  }
}

// ---------- kaynak model: düğümlerden three nesne ağacı ----------
const kaynak = await io.read(kaynakYol);
const kKok = kaynak.getRoot();
const deriler = kKok.listSkins();
if (deriler.length !== 1) throw new Error(`tek deri bekleniyordu, ${deriler.length} var`);
const kDeri = deriler[0], kEklem = kDeri.listJoints();
const kok = new THREE.Group(); // ölçek, dönüş ve yer bu gruba verilir
const nesne = new Map();
function agac(dugum, ust) {
  const o = kEklem.includes(dugum) ? new THREE.Bone() : new THREE.Object3D();
  o.name = dugum.getName();
  o.position.fromArray(dugum.getTranslation()); o.quaternion.fromArray(dugum.getRotation()); o.scale.fromArray(dugum.getScale());
  ust.add(o); nesne.set(dugum, o);
  for (const c of dugum.listChildren()) agac(c, o);
}
for (const d of kKok.getDefaultScene().listChildren()) agac(d, kok);
kok.updateMatrixWorld(true);
const kemikler = kEklem.map((d) => nesne.get(d));
const yalin = (ad) => ad.replace(/^mixamorig\d*[:_]?/, '');
const kb = new Map(kemikler.map((k) => [yalin(k.name), k]));
const eksik = oAd.filter((a) => a !== 'Root' && (!ESLE[a] || !kb.has(ESLE[a]))); // Mixamo'da kök kemik yok; Root oyundaki yerinde kalır
if (eksik.length) throw new Error(`eşleşmeyen kemik: ${eksik.join(' ')}`);
const kK = (oyunAdi) => kb.get(ESLE[oyunAdi]);
const kP = (oyunAdi) => kK(oyunAdi).getWorldPosition(new V3());

// ters bağlama matrisleri ve dinlenme duruşu aynı mı (değilse ağ bağlama duruşunda değildir)
const tbmK = kDeri.getInverseBindMatrices().getArray();
const TBM = kemikler.map((_, i) => new M4().fromArray(tbmK, i * 16));
let bagSapma = 0;
kemikler.forEach((k, i) => { const m = new M4().multiplyMatrices(k.matrixWorld, TBM[i]); const e = m.elements; for (let j = 0; j < 16; j++) bagSapma = Math.max(bagSapma, Math.abs(e[j] - (j % 5 === 0 ? 1 : 0))); });

// derili ağ (tek)
const agDugum = kKok.listNodes().filter((n) => n.getMesh() && n.getSkin());
if (agDugum.length !== 1) throw new Error(`tek derili ağ bekleniyordu, ${agDugum.length} var`);
const ilkeller = agDugum[0].getMesh().listPrimitives();
if (ilkeller.length !== 1) throw new Error(`tek ilkel bekleniyordu, ${ilkeller.length} var`);
const ilkel0 = ilkeller[0];
const oku = (er) => { const n = er.getCount(), b = er.getElementSize(), d = new Float32Array(n * b), g = []; for (let i = 0; i < n; i++) { er.getElement(i, g); d.set(g, i * b); } return d; };
const KP = oku(ilkel0.getAttribute('POSITION')), KN = oku(ilkel0.getAttribute('NORMAL')), KUV = oku(ilkel0.getAttribute('TEXCOORD_0'));
const KJ = oku(ilkel0.getAttribute('JOINTS_0')), KW = oku(ilkel0.getAttribute('WEIGHTS_0'));
const KI = ilkel0.getIndices() ? Uint32Array.from(ilkel0.getIndices().getArray()) : null;
const koseSay = KP.length / 3;

// yön ve taraf: ikisi de aynı yöne bakmalı, sol kol aynı yanda olmalı
const one = (P) => Math.sign(P('ball_l').z - P('foot_l').z);
if (one(oP) !== one(kP)) { kok.rotation.y = Math.PI; kok.updateMatrixWorld(true); console.log('model 180° döndürüldü'); }
if (Math.sign(oP('upperarm_l').x) !== Math.sign(kP('upperarm_l').x)) throw new Error('sol/sağ uyuşmuyor');

// ---------- 1. uzuvları oyunun dinlenme yönlerine çevir ----------
function dunyadaDondur(kemik, q) {
  const ust = kemik.parent.getWorldQuaternion(new Q4()), kendi = kemik.getWorldQuaternion(new Q4());
  kemik.quaternion.copy(ust.invert().multiply(q.clone().multiply(kendi)));
  kemik.updateMatrixWorld(true);
}
const hizaAcilari = {};
for (const y of ['l', 'r']) {
  const sira = [[`upperarm_${y}`, `lowerarm_${y}`], [`lowerarm_${y}`, `hand_${y}`], [`hand_${y}`, `middle_01_${y}`, `index_01_${y}`, `pinky_01_${y}`]];
  for (const p of ['thumb', 'index', 'middle', 'ring', 'pinky']) sira.push([`${p}_01_${y}`, `${p}_02_${y}`], [`${p}_02_${y}`, `${p}_03_${y}`]);
  sira.push([`thigh_${y}`, `calf_${y}`], [`calf_${y}`, `foot_${y}`]); // ayak çevrilmez: taban yere düz kalmalı
  for (const [b, c, i, p] of sira) {
    const dG = oP(c).sub(oP(b)).normalize(), dK = kP(c).sub(kP(b)).normalize();
    hizaAcilari[b] = derece(dK.angleTo(dG));
    dunyadaDondur(kK(b), new Q4().setFromUnitVectors(dK, dG));
    if (i) { // el: avuç düzlemi de eşlensin (işaret → serçe doğrultusu, eksen çevresinde)
      const duz = (v) => v.addScaledVector(dG, -v.dot(dG)).normalize();
      const aG = duz(oP(p).sub(oP(i))), aK = duz(kP(p).sub(kP(i)));
      const aci = Math.atan2(dG.dot(new V3().crossVectors(aK, aG)), aK.dot(aG));
      hizaAcilari[`${b}~avuç`] = derece(aci);
      dunyadaDondur(kK(b), new Q4().setFromAxisAngle(dG, aci));
    }
  }
}

// ---------- 2. ölçek ve yer (köşeler doğrusal deri ile pişirilir) ----------
function koseler() {
  const P = new Float32Array(koseSay * 3), N = new Float32Array(koseSay * 3);
  const BM = kemikler.map((k, i) => new M4().multiplyMatrices(k.matrixWorld, TBM[i]));
  const m = new M4(), v = new V3(), n = new V3(), nm = new THREE.Matrix3();
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < koseSay; i++) {
    m.elements.fill(0);
    for (let j = 0; j < 4; j++) {
      const w = KW[i * 4 + j]; if (w <= 0) continue;
      const e = BM[KJ[i * 4 + j]].elements;
      for (let c = 0; c < 16; c++) m.elements[c] += e[c] * w;
    }
    v.fromArray(KP, i * 3).applyMatrix4(m);
    n.fromArray(KN, i * 3).applyMatrix3(nm.setFromMatrix4(m)).normalize(); // eş ölçek: normal matrisi yerine yeter
    P.set([v.x, v.y, v.z], i * 3); N.set([n.x, n.y, n.z], i * 3);
    if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y;
  }
  return { P, N, minY, maxY };
}
let k0 = koseler();
const eski = JSON.parse(fs.readFileSync(path.join(KARAKTER, 'makehuman-erkek.json'), 'utf8'));
const olcek = Number(process.env.BOY ?? eski.boy_m) / (k0.maxY - k0.minY); // boy oyundaki adamla aynı: kapılar, koltuklar ona göre
kok.scale.multiplyScalar(olcek); kok.updateMatrixWorld(true);
k0 = koseler();
const bilek = (P) => P('foot_l').add(P('foot_r')).multiplyScalar(0.5);
const bO = bilek(oP), bK = bilek(kP);
kok.position.add(new V3(bO.x - bK.x, -k0.minY, bO.z - bK.z)); kok.updateMatrixWorld(true);
const { P: KONUM, N: NORMAL, minY, maxY } = koseler();
const boy = maxY - minY;
const bacak = (P) => P('thigh_l').distanceTo(P('calf_l')) + P('calf_l').distanceTo(P('foot_l'));
const bacakOran = bacak(kP) / bacak(oP);

// ---------- 3. yeni iskelet ve ağırlıklar ----------
const yW = new Map();
yW.set('Root', oW.get('Root').clone());
for (const ad of oAd) if (ad !== 'Root') yW.set(ad, new M4().compose(kP(ad), oQ(ad), new V3(1, 1, 1)));
const iskeletW = new M4().fromArray(oIskelet.getWorldMatrix());
const yerelM = (ad) => new M4().copy(oUst.get(ad) === oIskelet.getName() || !yW.has(oUst.get(ad)) ? iskeletW : yW.get(oUst.get(ad))).invert().multiply(yW.get(ad));

const tersEsle = new Map(Object.entries(ESLE).map(([o, r]) => [r, o]));
const oyunSira = new Map(oAd.map((a, i) => [a, i]));
const kOyun = kemikler.map((kemik) => {
  for (let k = kemik; k && k.isBone; k = k.parent) { const o = tersEsle.get(yalin(k.name)); if (o) return oyunSira.get(o); }
  return oyunSira.get('pelvis');
});
const EKLEM = new Uint8Array(koseSay * 4), AGIRLIK = new Float32Array(koseSay * 4);
for (let i = 0; i < koseSay; i++) {
  const t = new Map();
  for (let j = 0; j < 4; j++) { const w = KW[i * 4 + j]; if (w > 0) { const o = kOyun[KJ[i * 4 + j]]; t.set(o, (t.get(o) ?? 0) + w); } }
  const sirali = [...t].sort((a, b) => b[1] - a[1]).slice(0, 4), top = sirali.reduce((s, [, w]) => s + w, 0) || 1;
  sirali.forEach(([j, w], n) => { EKLEM[i * 4 + n] = j; AGIRLIK[i * 4 + n] = w / top; });
  if (!sirali.length) { EKLEM[i * 4] = oyunSira.get('pelvis'); AGIRLIK[i * 4] = 1; }
}

// ---------- dokular (kaynak malzemeden) ----------
const kMalz = ilkel0.getMaterial();
const kDoku = { renk: kMalz.getBaseColorTexture(), normal: kMalz.getNormalTexture(), pm: kMalz.getMetallicRoughnessTexture() };
const dokuBilgi = {};
async function webp(ad, boyut, secenek) {
  const t = kDoku[ad]; if (!t) return null;
  const cikis = await sharp(Buffer.from(t.getImage())).resize(boyut, boyut).webp(secenek).toBuffer();
  return cikis;
}
// pürüzlülük/metal dokusu: metal kanalı (B) neredeyse boşsa doku yerine sabit metal 0 yeter mi diye bakılır
const pmIstat = kDoku.pm ? await sharp(Buffer.from(kDoku.pm.getImage())).stats() : null;
const metalOrt = pmIstat ? +(pmIstat.channels[2].mean / 255).toFixed(3) : 0;
const purOrt = pmIstat ? +(pmIstat.channels[1].mean / 255).toFixed(3) : null;

// ---------- 4. belge ----------
async function belgeKur(renkBoyu, dokuBoyu) {
  const doc = new Document(), tampon = doc.createBuffer();
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const kAsset = kKok.getAsset(); // Tripo'nun yapay zekâ üretim etiketi (extras.AIGC) çıktıda da kalsın
  if (kAsset.extras) Object.assign(doc.getRoot().getAsset(), { extras: kAsset.extras, copyright: 'Tripo ile üretildi (ücretli plan)' });
  const sahne = doc.createScene('Scene');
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

  const dk = async (ad, secenek) => {
    const boyut = ad === 'renk' ? renkBoyu : dokuBoyu;
    const b = await webp(ad, boyut, secenek); if (!b) return null;
    dokuBilgi[`${ad}@${boyut}`] = `${Math.round(b.length / 1024)} KB`;
    return doc.createTexture(ad).setImage(new Uint8Array(b)).setMimeType('image/webp');
  };
  const m = doc.createMaterial('govde').setBaseColorTexture(await dk('renk', { quality: 86 }));
  const nd = await dk('normal', { quality: 92 }); if (nd) m.setNormalTexture(nd);
  const pd = await dk('pm', { quality: 88 }); if (pd) m.setMetallicRoughnessTexture(pd);
  m.setRoughnessFactor(1).setMetallicFactor(1); // kaynakta çarpan yok (glTF varsayılanı 1): değerler dokudan

  const er = (ad, tip, dizi) => doc.createAccessor(ad).setType(tip).setArray(dizi).setBuffer(tampon);
  const ilkel = doc.createPrimitive().setMaterial(m)
    .setAttribute('POSITION', er('konum', 'VEC3', KONUM)).setAttribute('NORMAL', er('normal', 'VEC3', NORMAL)).setAttribute('TEXCOORD_0', er('uv', 'VEC2', KUV))
    .setAttribute('JOINTS_0', er('eklem', 'VEC4', EKLEM)).setAttribute('WEIGHTS_0', er('agirlik', 'VEC4', AGIRLIK));
  if (KI) ilkel.setIndices(er('indis', 'SCALAR', KI));
  iskelet.addChild(doc.createNode('govde').setMesh(doc.createMesh('govde').addPrimitive(ilkel)).setSkin(deri));

  // klipler: dönüşler aynen; pelvis ötelemesine dinlenme farkı eklenir; öbür ötelemeler ve ölçekler atılır
  const yerelKonum = (M, ad, ust) => new V3().setFromMatrixPosition(new M4().copy(ust).invert().multiply(M.get(ad)));
  const pE = yerelKonum(oW, 'pelvis', oW.get('Root')).toArray(), pY = yerelKonum(yW, 'pelvis', yW.get('Root')).toArray();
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
  return doc;
}
const ucgenSay = (doc) => doc.getRoot().listMeshes().reduce((s, me) => s + me.listPrimitives().reduce((t, p) => t + (p.getIndices() ? p.getIndices().getCount() : p.getAttribute('POSITION').getCount()) / 3, 0), 0);

const pc = await belgeKur(DOKU_BOYU, DOKU_BOYU);
await pc.transform(weld(), dedup(), prune());
const pcUcgen = ucgenSay(pc);
await pc.transform(meshopt({ encoder: MeshoptEncoder }));
const glbYol = path.join(KARAKTER, `${ciktiAd}.glb`);
await io.write(glbYol, pc);

const mb = await belgeKur(MOBIL_RENK, MOBIL_DOKU); // yüz renk dokusunda: 512'de gözler bulanıklaşıyor
await mb.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: MOBIL_ORAN, error: 0.004 }), dedup(), prune());
const mbUcgen = ucgenSay(mb);
await mb.transform(meshopt({ encoder: MeshoptEncoder }));
const mbYol = path.join(KARAKTER, `${ciktiAd}-mobil.glb`);
await io.write(mbYol, mb);

// ---------- bilgi dosyası ----------
const dPelvis = new V3().setFromMatrixPosition(yW.get('pelvis')).y - oP('pelvis').y;
const bilgi = {
  ...eski,
  ad: ciktiAd,
  kaynak: `Tripo ile üretildi (ücretli plan, ${path.basename(kaynakYol)}); araclar/tripo-donustur.mjs ile oyunun iskeletine bağlandı`,
  boy_m: +boy.toFixed(3),
  ucgen: { pc: pcUcgen, mobil: mbUcgen },
  cizim: { pc: 1, mobil: 1 },
  diz_ileri: true, // glb-karakter.js: dururken diz ileri bükülsün (kalın pantolonda yana kaçan diz kırık gibi görünüyordu)
  lisans: 'Gövde ve dokular Tripo (ücretli plan, ticari kullanım hakkı kullanıcıda); animasyonlar Quaternius Universal Animation Library CC0 (LISANSLAR.md)',
  adim_hizi_m_sn: Object.fromEntries(Object.entries(eski.adim_hizi_m_sn).map(([k, v]) => [k, +(v * bacakOran).toFixed(3)])),
  yuruyus: { ...eski.yuruyus, kalca_dinlenme_m: +(eski.yuruyus.kalca_dinlenme_m + dPelvis).toFixed(3), klipler: { kos: { ...eski.yuruyus.klipler.kos,
    basis_boyu_m: +(eski.yuruyus.klipler.kos.basis_boyu_m * bacakOran).toFixed(3),
    kalca_ort_m: +(eski.yuruyus.kalca_dinlenme_m + dPelvis - (eski.yuruyus.kalca_dinlenme_m - eski.yuruyus.klipler.kos.kalca_ort_m) * bacakOran).toFixed(3) } } },
};
fs.writeFileSync(path.join(KARAKTER, `${ciktiAd}.json`), `${JSON.stringify(bilgi, null, 2)}\n`);

const buyuk = Object.entries(hizaAcilari).filter(([, a]) => Math.abs(a) > 12).map(([k, a]) => `${k} ${a}°`);
console.log(JSON.stringify({
  bagSapma: +bagSapma.toFixed(4), olcek: +olcek.toFixed(4), boy_m: bilgi.boy_m, bacakOran: +bacakOran.toFixed(3), pelvisFarkY_m: +dPelvis.toFixed(3),
  hiza: { kol: [hizaAcilari.upperarm_l, hizaAcilari.lowerarm_l], bacak: [hizaAcilari.thigh_l, hizaAcilari.calf_l], el: [hizaAcilari.hand_l, hizaAcilari['hand_l~avuç']], buyukler: buyuk },
  ucgen: { pc: pcUcgen, mobil: mbUcgen }, pm: { metalOrt, purOrt }, doku: dokuBilgi, klip: oKok.listAnimations().map((a) => a.getName()),
  glb_kb: Math.round(fs.statSync(glbYol).size / 1024), mobil_kb: Math.round(fs.statSync(mbYol).size / 1024),
}, null, 1));
