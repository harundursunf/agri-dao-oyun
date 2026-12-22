// Microsoft Rocketbox avatarını (FBX + TGA, MIT) oyunun karakter GLB'sine çevirir; Blender gerekmez.
// Yöntem: avatarın gövdesi oyunun şimdiki iskeletine bağlanır. Yeni iskelet = oyunun kemik adları, sıradüzeni ve
// dinlenme dönüşleri + avatarın eklem yerleri. Böylece oyunun klipleri (yerel dönüşler) ve kemik adına bağlı bütün
// ayarlar (yürüme, oturma, araç, motor) olduğu gibi çalışır. Adımlar:
//   1. Avatarın kolları, elleri, parmakları ve bacakları oyun iskeletinin dinlenme yönlerine çevrilir (iki model aynı
//      duruşta olsun diye; omurga ve köprücük çevrilmez, onların eklem yeri iskeletten iskelete değişir).
//   2. Boy oyundaki adamın boyuna eşitlenir (ölçek), tabanlar sıfıra, bilekler oyunun bileklerinin üstüne. Kalça eklemi
//      iki iskelette farklı yükseklikte (biped'de daha aşağıda): bacak boyu oranı kliplere ve adım ölçülerine uygulanır.
//   3. Köşeler bu duruşta pişirilir; ağırlıklar oyun kemiklerine aktarılır (yüz kemikleri → head).
//   4. Klipler oyun GLB'sinden alınır: dönüşler aynen; yalnız pelvis ötelemesi kalır, dinlenmeden sapması bacak oranıyla çarpılır.
// Kullanım: node araclar/rocketbox-donustur.mjs <avatar klasörü> <avatar adı> <doku öneki> <çıktı adı>
//   örn.:   node araclar/rocketbox-donustur.mjs ciktilar/karakter/rocketbox/kaynak/Male_Adult_02 Male_Adult_02 m003 rocketbox-erkek-2
// Bağımlılıklar C:/agrioyun/node_modules'tan okunur (three, gltf-transform, meshoptimizer, sharp); o depo salt okunur.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const [rbKlasor, avatar, onek, ciktiAd] = process.argv.slice(2);
if (!ciktiAd) { console.error('kullanım: <avatar klasörü> <avatar adı> <doku öneki> <çıktı adı>'); process.exit(1); }
const PROJE = 'C:/agrioyun';
const KARAKTER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../ornek/modeller/karakter');
const DOKU_BOYU = Number(process.env.DOKU ?? 1024), ALFA_ESIK = Number(process.env.ALFA ?? 0.5);

const iste = createRequire(pathToFileURL(`${PROJE}/package.json`));
const THREE = await import(pathToFileURL(`${PROJE}/node_modules/three/build/three.module.js`).href);
globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) }; // FBXLoader doku yüklemeye kalkar; dokuları kendimiz okuyoruz
const { FBXLoader } = await import(pathToFileURL(`${PROJE}/node_modules/three/examples/jsm/loaders/FBXLoader.js`).href);
const { Document, NodeIO } = iste('@gltf-transform/core');
const { ALL_EXTENSIONS, EXTTextureWebP } = iste('@gltf-transform/extensions');
const { weld, dedup, prune, meshopt } = iste('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder } = iste('meshoptimizer');
const sharp = iste('sharp');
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

// ---------- kemik eşlemesi: oyun adı → 3ds Max biped adı ----------
const ESLE = { Root: 'Bip01', pelvis: 'Bip01_Pelvis', spine_01: 'Bip01_Spine', spine_02: 'Bip01_Spine1', spine_03: 'Bip01_Spine2', neck_01: 'Bip01_Neck', head: 'Bip01_Head' };
for (const [y, Y] of [['l', 'L'], ['r', 'R']]) {
  for (const [o, r] of [['clavicle', 'Clavicle'], ['upperarm', 'UpperArm'], ['lowerarm', 'Forearm'], ['hand', 'Hand'], ['thigh', 'Thigh'], ['calf', 'Calf'], ['foot', 'Foot'], ['ball', 'Toe0']]) ESLE[`${o}_${y}`] = `Bip01_${Y}_${r}`;
  [['thumb', 0], ['index', 1], ['middle', 2], ['ring', 3], ['pinky', 4]].forEach(([p, n]) => {
    ESLE[`${p}_01_${y}`] = `Bip01_${Y}_Finger${n}`; ESLE[`${p}_02_${y}`] = `Bip01_${Y}_Finger${n}1`; ESLE[`${p}_03_${y}`] = `Bip01_${Y}_Finger${n}2`;
  });
}

// ---------- avatar ----------
const fbxVeri = fs.readFileSync(path.join(rbKlasor, 'Export', `${avatar}.fbx`));
const fbx = new FBXLoader().parse(fbxVeri.buffer.slice(fbxVeri.byteOffset, fbxVeri.byteOffset + fbxVeri.byteLength), '');
let ag = null;
fbx.traverse((o) => { if (o.isSkinnedMesh) { if (ag) throw new Error('birden çok derili ağ'); ag = o; } });
fbx.scale.setScalar(0.01); // santimetre → metre
fbx.updateMatrixWorld(true);
const rb = new Map(ag.skeleton.bones.map((k) => [k.name, k]));
const eksik = oAd.filter((a) => a !== 'Root' && (!ESLE[a] || !rb.has(ESLE[a]))); // biped kökü deride yok; Root oyundaki yerinde kalır
if (eksik.length) throw new Error(`eşleşmeyen kemik: ${eksik.join(' ')}`);
const rK = (oyunAdi) => rb.get(ESLE[oyunAdi]);
const rP = (oyunAdi) => rK(oyunAdi).getWorldPosition(new V3());

// yön ve taraf: ikisi de +Z'ye bakmalı, sol kol aynı yanda olmalı
const one = (P) => Math.sign(P('ball_l').z - P('foot_l').z);
if (one(oP) !== one(rP)) { fbx.rotation.y = Math.PI; fbx.updateMatrixWorld(true); console.log('avatar 180° döndürüldü'); }
if (Math.sign(oP('upperarm_l').x) !== Math.sign(rP('upperarm_l').x)) throw new Error('sol/sağ uyuşmuyor');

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
    const dG = oP(c).sub(oP(b)).normalize(), dR = rP(c).sub(rP(b)).normalize();
    hizaAcilari[b] = derece(dR.angleTo(dG));
    dunyadaDondur(rK(b), new Q4().setFromUnitVectors(dR, dG));
    if (i) { // el: avuç düzlemi de eşlensin (işaret → serçe doğrultusu, eksen çevresinde)
      const duz = (v) => v.addScaledVector(dG, -v.dot(dG)).normalize();
      const aG = duz(oP(p).sub(oP(i))), aR = duz(rP(p).sub(rP(i)));
      const aci = Math.atan2(dG.dot(new V3().crossVectors(aR, aG)), aR.dot(aG));
      hizaAcilari[`${b}~avuç`] = derece(aci);
      dunyadaDondur(rK(b), new Q4().setFromAxisAngle(dG, aci));
    }
  }
}

// ---------- 2. ölçek ve yer ----------
const konum = ag.geometry.attributes.position, normal = ag.geometry.attributes.normal, uv = ag.geometry.attributes.uv;
const sI = ag.geometry.attributes.skinIndex, sW = ag.geometry.attributes.skinWeight;
const koseSay = konum.count;
function koseler() {
  const P = new Float32Array(koseSay * 3), N = new Float32Array(koseSay * 3), v = new V3(), n = new V3();
  let minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < koseSay; i++) {
    v.fromBufferAttribute(konum, i); n.fromBufferAttribute(normal, i).multiplyScalar(0.5).add(v); // normal: yarım santim ötedeki noktayla
    ag.applyBoneTransform(i, v).applyMatrix4(ag.matrixWorld); ag.applyBoneTransform(i, n).applyMatrix4(ag.matrixWorld);
    n.sub(v).normalize();
    P.set([v.x, v.y, v.z], i * 3); N.set([n.x, n.y, n.z], i * 3);
    if (v.y < minY) minY = v.y; if (v.y > maxY) maxY = v.y;
  }
  return { P, N, minY, maxY };
}
let k0 = koseler();
const eski = JSON.parse(fs.readFileSync(path.join(KARAKTER, 'makehuman-erkek.json'), 'utf8'));
const olcek = Number(process.env.BOY ?? eski.boy_m) / (k0.maxY - k0.minY); // boy oyundaki adamla aynı: kapılar, koltuklar ona göre
fbx.scale.multiplyScalar(olcek); fbx.updateMatrixWorld(true);
k0 = koseler();
const bilek = (P) => P('foot_l').add(P('foot_r')).multiplyScalar(0.5);
const bO = bilek(oP), bR = bilek(rP);
fbx.position.add(new V3(bO.x - bR.x, -k0.minY, bO.z - bR.z)); fbx.updateMatrixWorld(true);
const { P: KONUM, N: NORMAL, minY, maxY } = koseler();
const boy = maxY - minY;
const bacak = (P) => P('thigh_l').distanceTo(P('calf_l')) + P('calf_l').distanceTo(P('foot_l'));
const bacakOran = bacak(rP) / bacak(oP);

// ---------- 3. yeni iskelet ve ağırlıklar ----------
const yW = new Map();
yW.set('Root', oW.get('Root').clone());
for (const ad of oAd) if (ad !== 'Root') yW.set(ad, new M4().compose(rP(ad), oQ(ad), new V3(1, 1, 1)));
const iskeletW = new M4().fromArray(oIskelet.getWorldMatrix());
const yerelM = (ad) => new M4().copy(oUst.get(ad) === oIskelet.getName() || !yW.has(oUst.get(ad)) ? iskeletW : yW.get(oUst.get(ad))).invert().multiply(yW.get(ad));

const tersEsle = new Map(Object.entries(ESLE).map(([o, r]) => [r, o]));
const oyunSira = new Map(oAd.map((a, i) => [a, i]));
const rbOyun = ag.skeleton.bones.map((kemik) => {
  for (let k = kemik; k; k = k.parent) { const o = tersEsle.get(k.name); if (o && o !== 'Root') return oyunSira.get(o); }
  return oyunSira.get('pelvis');
});
const EKLEM = new Uint8Array(koseSay * 4), AGIRLIK = new Float32Array(koseSay * 4);
for (let i = 0; i < koseSay; i++) {
  const t = new Map();
  for (const [j, w] of [[sI.getX(i), sW.getX(i)], [sI.getY(i), sW.getY(i)], [sI.getZ(i), sW.getZ(i)], [sI.getW(i), sW.getW(i)]]) if (w > 0) t.set(rbOyun[j], (t.get(rbOyun[j]) ?? 0) + w);
  const sirali = [...t].sort((a, b) => b[1] - a[1]).slice(0, 4), top = sirali.reduce((s, [, w]) => s + w, 0) || 1;
  sirali.forEach(([j, w], n) => { EKLEM[i * 4 + n] = j; AGIRLIK[i * 4 + n] = w / top; });
  if (!sirali.length) { EKLEM[i * 4] = oyunSira.get('pelvis'); AGIRLIK[i * 4] = 1; }
}

// ---------- dokular ----------
function tgaOku(dosya) {
  const b = fs.readFileSync(dosya), w = b.readUInt16LE(12), h = b.readUInt16LE(14), bpp = b[16];
  if (b[2] !== 2 || b[1] !== 0 || ![24, 32].includes(bpp)) throw new Error(`desteklenmeyen TGA (${path.basename(dosya)}): tür ${b[2]}, ${bpp} bit`);
  const k = bpp / 8, bas = 18 + b[0], ustten = (b[17] & 0x20) !== 0, veri = Buffer.alloc(w * h * k);
  for (let y = 0; y < h; y++) {
    let s = bas + (ustten ? y : h - 1 - y) * w * k, d = y * w * k;
    for (let x = 0; x < w; x++, s += k, d += k) { veri[d] = b[s + 2]; veri[d + 1] = b[s + 1]; veri[d + 2] = b[s]; if (k === 4) veri[d + 3] = b[s + 3]; }
  }
  return { veri, w, h, k };
}
async function webp(ad, secenek) {
  const t = tgaOku(path.join(rbKlasor, 'Textures', `${onek}_${ad}.tga`));
  let yari = 0;
  if (t.k === 4) { let n = 0; for (let i = 3; i < t.veri.length; i += 4 * 16) { n++; if (t.veri[i] > 12 && t.veri[i] < 243) yari++; } yari = +(yari / n * 100).toFixed(1); }
  const cikis = await sharp(t.veri, { raw: { width: t.w, height: t.h, channels: t.k } }).resize(DOKU_BOYU, DOKU_BOYU).webp(secenek).toBuffer();
  return { cikis, yari, kb: Math.round(cikis.length / 1024) };
}

// ---------- 4. belge ----------
const doc = new Document(), tampon = doc.createBuffer();
doc.createExtension(EXTTextureWebP).setRequired(true);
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

const dokuBilgi = {};
async function doku(ad, secenek) {
  const d = await webp(ad, secenek); dokuBilgi[ad] = `${d.kb} KB${d.yari ? `, yarı saydam %${d.yari}` : ''}`;
  return doc.createTexture(`${onek}_${ad}`).setImage(new Uint8Array(d.cikis)).setMimeType('image/webp');
}
const RENK = { quality: 84 }, NORM = { quality: 92 };
const MALZEME = {
  body: { ag: 'govde', m: doc.createMaterial('govde').setBaseColorTexture(await doku('body_color', RENK)).setNormalTexture(await doku('body_normal', NORM)).setRoughnessFactor(0.82).setMetallicFactor(0) },
  head: { ag: 'kafa', m: doc.createMaterial('kafa').setBaseColorTexture(await doku('head_color', RENK)).setNormalTexture(await doku('head_normal', NORM)).setRoughnessFactor(0.66).setMetallicFactor(0) },
  opacity: { ag: 'sac', m: doc.createMaterial('sac').setBaseColorTexture(await doku('opacity_color', { quality: 86, alphaQuality: 92 })).setRoughnessFactor(1).setMetallicFactor(0).setAlphaMode(process.env.SAC === 'kes' ? 'MASK' : 'BLEND').setAlphaCutoff(ALFA_ESIK).setDoubleSided(true) },
};
const malzemeler = [].concat(ag.material);
const koseListe = { body: [], head: [], opacity: [] };
for (const g of ag.geometry.groups.length ? ag.geometry.groups : [{ start: 0, count: koseSay, materialIndex: 0 }]) {
  const ad = (malzemeler[g.materialIndex]?.name ?? '').toLowerCase();
  const tur = ad.includes('opacity') ? 'opacity' : ad.includes('head') ? 'head' : 'body';
  for (let i = g.start; i < g.start + g.count; i++) koseListe[tur].push(i);
}
const ucgen = {};
for (const [tur, liste] of Object.entries(koseListe)) {
  if (!liste.length) continue;
  const n = liste.length, p = new Float32Array(n * 3), nr = new Float32Array(n * 3), t = new Float32Array(n * 2), j = new Uint8Array(n * 4), w = new Float32Array(n * 4);
  liste.forEach((i, s) => {
    p.set(KONUM.subarray(i * 3, i * 3 + 3), s * 3); nr.set(NORMAL.subarray(i * 3, i * 3 + 3), s * 3);
    t.set([uv.getX(i), 1 - uv.getY(i)], s * 2); j.set(EKLEM.subarray(i * 4, i * 4 + 4), s * 4); w.set(AGIRLIK.subarray(i * 4, i * 4 + 4), s * 4);
  });
  const er = (ad, tip, dizi) => doc.createAccessor(`${MALZEME[tur].ag}_${ad}`).setType(tip).setArray(dizi).setBuffer(tampon);
  const ilkel = doc.createPrimitive().setMaterial(MALZEME[tur].m)
    .setAttribute('POSITION', er('konum', 'VEC3', p)).setAttribute('NORMAL', er('normal', 'VEC3', nr)).setAttribute('TEXCOORD_0', er('uv', 'VEC2', t))
    .setAttribute('JOINTS_0', er('eklem', 'VEC4', j)).setAttribute('WEIGHTS_0', er('agirlik', 'VEC4', w));
  iskelet.addChild(doc.createNode(MALZEME[tur].ag).setMesh(doc.createMesh(MALZEME[tur].ag).addPrimitive(ilkel)).setSkin(deri));
  ucgen[MALZEME[tur].ag] = n / 3;
}

// klipler: dönüşler aynen; pelvis ötelemesine dinlenme farkı eklenir; öbür ötelemeler ve ölçekler atılır
const yerelKonum = (M, ad, ust) => new V3().setFromMatrixPosition(new M4().copy(ust).invert().multiply(M.get(ad)));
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

await doc.transform(weld(), dedup(), prune(), meshopt({ encoder: MeshoptEncoder }));
const glbYol = path.join(KARAKTER, `${ciktiAd}.glb`);
await io.write(glbYol, doc);

// ---------- bilgi dosyası ----------
const dPelvis = new V3().setFromMatrixPosition(yW.get('pelvis')).y - oP('pelvis').y;
const toplamUcgen = Object.values(ucgen).reduce((a, b) => a + b, 0);
const bilgi = {
  ...eski,
  ad: ciktiAd,
  kaynak: `Microsoft Rocketbox ${avatar} (github.com/microsoft/Microsoft-Rocketbox, MIT); araclar/rocketbox-donustur.mjs ile oyunun iskeletine bağlandı`,
  boy_m: +boy.toFixed(3),
  ucgen: { pc: toplamUcgen, mobil: toplamUcgen },
  cizim: { pc: Object.keys(ucgen).length, mobil: Object.keys(ucgen).length },
  lisans: 'Gövde ve dokular Microsoft Rocketbox, MIT (© 2020 Microsoft); animasyonlar Quaternius Universal Animation Library CC0 (LISANSLAR.md)',
  adim_hizi_m_sn: Object.fromEntries(Object.entries(eski.adim_hizi_m_sn).map(([k, v]) => [k, +(v * bacakOran).toFixed(3)])),
  yuruyus: { ...eski.yuruyus, kalca_dinlenme_m: +(eski.yuruyus.kalca_dinlenme_m + dPelvis).toFixed(3), klipler: { kos: { ...eski.yuruyus.klipler.kos,
    basis_boyu_m: +(eski.yuruyus.klipler.kos.basis_boyu_m * bacakOran).toFixed(3),
    kalca_ort_m: +(eski.yuruyus.kalca_dinlenme_m + dPelvis - (eski.yuruyus.kalca_dinlenme_m - eski.yuruyus.klipler.kos.kalca_ort_m) * bacakOran).toFixed(3) } } },
};
fs.writeFileSync(path.join(KARAKTER, `${ciktiAd}.json`), `${JSON.stringify(bilgi, null, 2)}\n`);

const buyuk = Object.entries(hizaAcilari).filter(([, a]) => Math.abs(a) > 12).map(([k, a]) => `${k} ${a}°`);
console.log(JSON.stringify({
  olcek: +olcek.toFixed(4), boy_m: bilgi.boy_m, bacakOran: +bacakOran.toFixed(3), pelvisFarkY_m: +dPelvis.toFixed(3),
  hiza: { kol: [hizaAcilari.upperarm_l, hizaAcilari.lowerarm_l], bacak: [hizaAcilari.thigh_l, hizaAcilari.calf_l], el: [hizaAcilari.hand_l, hizaAcilari['hand_l~avuç']], buyukler: buyuk },
  ucgen, doku: dokuBilgi, klip: oKok.listAnimations().map((a) => a.getName()), glb_kb: Math.round(fs.statSync(glbYol).size / 1024),
}, null, 1));
