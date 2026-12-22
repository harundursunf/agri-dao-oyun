// Microsoft Rocketbox hareketlerini (FBX, MIT) oyunun iskeletine aktarır; Blender gerekmez.
// Çıktı: ornek/modeller/karakter/hareket.json (ölçüler, kemik sırası, gevşek el) + hareket.bin (Int16 dönüşler, Float32 kalça).
// Yalnız yaya hâli kullanır (glb-karakter.js hareketMotoru). Karakter GLB'lerinin içindeki klipler durur: sürücü, motor ve
// oturan oyuncu el tutuşunu onlardan alır.
// Yöntem: oyundaki bütün GLB karakterlerin dinlenme dönüşleri aynı, bu yüzden tek dosya hepsine uyar.
//   1. Rocketbox avatarı (Male_Adult_02) rocketbox-donustur.mjs'teki gibi oyunun dinlenme yönlerine çevrilir; her kemik için
//      sabit = (avatar dünya dönüşü)⁻¹ · (oyun dinlenme dünya dönüşü).
//   2. Hareketin her karesinde oyun kemiğinin dünya dönüşü = kaynak dünya dönüşü · sabit; üst kemiğe göre yerele çevrilir.
//   3. Yürüme ve koşuda ilerleme çıkarılır (karakteri oyun yürütür), kalçanın salınımı kalır. Kalça konumu bacak boyuna bölünür:
//      oyun her modelin kendi bacak boyuyla çarpar ve tabanı yere oturtur.
//   4. Faz: sol ayağın kalçanın altından geçtiği an 0,25 sayılır (faz_kay); değişik hızdaki klipler böyle üst üste biner.
//   5. Geçişlerde (kalkış, duruş, dönüş) kökün yolu ayrı yazılır: ileri ve yana alınan yol (kökün kendi yönünde, bacak boyuna bölünmüş)
//      ve dönme açısı. Kalça köke göredir; oyun kaydı kendi hızına göre ağırlaştırıp hızlandırır.
//   6. Oturan kişi (Apo; ornek/oturan-canli.js) ayrı dosyada: hareket-otur.json + .bin. Yalnız omurga, baş ve kollar. Omurga ve baş:
//      ortalamasından farkı (oyundaki oturuşun üstüne eklenir). Kollar: yerel dönüş + ağırlık; el aşağıdayken ağırlık 0'dır, oyunda el
//      dizin üstünde kalır. Parmaklar: kayıt başına tek duruş (el havadayken ortalaması). Ayakta konuşma kayıtlarından ellerin kalkıp indiği yerler jest olarak kesilir.
// Kullanım: node araclar/hareket-donustur.mjs [yaya|otur]        (kaynaklar: ciktilar/karakter/rocketbox/hareket/<ad>.fbx, yoksa indirir)
// Bağımlılıklar C:/agrioyun/node_modules'tan okunur; o depo salt okunur.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PROJE = 'C:/agrioyun', KARAKTER = path.join(KOK, 'ornek/modeller/karakter'), KAYNAK = path.join(KOK, 'ciktilar/karakter/rocketbox/hareket');
const AVATAR = path.join(KOK, 'ciktilar/karakter/rocketbox/kaynak/Male_Adult_02/Export/Male_Adult_02.fbx');
const DEPO = 'https://raw.githubusercontent.com/microsoft/Microsoft-Rocketbox/master/Assets/Animations/all_animations_max_motextr_';

// ad: oyundaki ad · tur: loko (yürüme ve koşu, hıza göre karışır) / bekle (durma, sırayla oynar) · ks: saniyede kare
const KLIPLER = [
  { ad: 'yuru_yavas', kaynak: 'm_walk_slow_02', tur: 'loko', kosu: false, ks: 30 },
  { ad: 'yuru', kaynak: 'm_walk_fast_01', tur: 'loko', kosu: false, ks: 30 },
  { ad: 'yuru_hizli', kaynak: 'm_walk_fast_02', tur: 'loko', kosu: false, ks: 30 },
  { ad: 'kos_yavas', kaynak: 'm_run_slow_01', tur: 'loko', kosu: true, ks: 30 },
  { ad: 'kos_orta', kaynak: 'm_run_neutral', tur: 'loko', kosu: true, ks: 30 },
  { ad: 'kos_hizli', kaynak: 'm_run_fast_01', tur: 'loko', kosu: true, ks: 30 },
  { ad: 'bekle_1', kaynak: 'm_idle_neutral_01', tur: 'bekle', ks: 15 },
  { ad: 'bekle_2', kaynak: 'm_idle_neutral_09', tur: 'bekle', ks: 15 },
  { ad: 'bekle_3', kaynak: 'm_idle_neutral_06', tur: 'bekle', ks: 15 }, // ağırlığı bir ayaktan öbürüne verir
];
// Geçişler (2026-12-22): durmadan yürümeye/koşuya kalkış, duruş, yerinde dönüp yürüme. ayna: sağ-sol çevrilmiş kopyası da yazılır (öbür ayak,
// öbür yön; en akıcı kayıt seçildi). cins: kalk / dur / don · kosu: koşudan ya da koşuya ·
// yumusak: kayıttaki titremeyi silen yumuşatma (kare)
const GECISLER = [
  { ad: 'kalk', kaynak: 'm_walk_start', cins: 'kalk', kosu: false },
  { ad: 'kalk_kos', kaynak: 'm_run_start', cins: 'kalk', kosu: true, yumusak: 0.7 },
  { ad: 'dur', kaynak: 'm_walk_stop', cins: 'dur', kosu: false, yumusak: 1 }, // 0,83. sn'de tek karelik titreme var
  { ad: 'dur_kos', kaynak: 'm_run_stop', cins: 'dur', kosu: true, yumusak: 0.7 },
  { ad: 'don_60', kaynak: 'm_turn_left_60_to_walk', cins: 'don', aci: 60 },
  { ad: 'don_120', kaynak: 'm_turn_right_120_to_walk', cins: 'don', aci: -120 },
  { ad: 'don_180', kaynak: 'm_turn_left_180_to_walk', cins: 'don', aci: 180 },
];
// tur: konus (jest; bas–son: kaynaktaki saniye) / dinle (baş sallama) / bekle (uzun, sırayla) / olay (beklerken arada bir)
const OTUR = [
  { ad: 'konus_n1', kaynak: 'm_gestic_talk_neutral_01', tur: 'konus', ks: 15 },
  { ad: 'konus_n2', kaynak: 'm_gestic_talk_neutral_02', tur: 'konus', ks: 15 },
  { ad: 'konus_r1', kaynak: 'm_gestic_talk_relaxed_01', tur: 'konus', ks: 15 },
  { ad: 'konus_r2', kaynak: 'm_gestic_talk_relaxed_02', tur: 'konus', ks: 15 },
  { ad: 'dinle_1', kaynak: 'm_gestic_listen_accept_01', tur: 'dinle', ks: 15 },
  { ad: 'dinle_2', kaynak: 'm_gestic_listen_accept_04', tur: 'dinle', ks: 15 },
  { ad: 'bekle_1', kaynak: 'm_sit_chair_idle_relaxed_01', tur: 'bekle', ks: 10 },
  { ad: 'bekle_2', kaynak: 'm_sit_chair_idle_neutral_01', tur: 'bekle', ks: 10 },
  { ad: 'bakin', kaynak: 'm_sit_chair_idle_look_around', tur: 'olay', ks: 15 },
  { ad: 'yuz', kaynak: 'm_sit_chair_idle_touch_face', tur: 'olay', ks: 15 },
  { ad: 'dusun', kaynak: 'm_sit_chair_gestic_thoughtful', tur: 'olay', ks: 15 },
  { ad: 'toz', kaynak: 'm_sit_chair_idle_dust', tur: 'olay', ks: 15 },
];
const KUME = process.argv[2] ?? 'hepsi';
const YON = { m_idle: 'static', m_walk: 'xy', m_run_: 'xy', m_sit_: 'static', m_gest: 'static', m_turn: 'xyz' };

const iste = createRequire(pathToFileURL(`${PROJE}/package.json`));
const THREE = await import(pathToFileURL(`${PROJE}/node_modules/three/build/three.module.js`).href);
globalThis.document ??= { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
const { FBXLoader } = await import(pathToFileURL(`${PROJE}/node_modules/three/examples/jsm/loaders/FBXLoader.js`).href);
const { NodeIO } = iste('@gltf-transform/core');
const { ALL_EXTENSIONS } = iste('@gltf-transform/extensions');
const { MeshoptDecoder } = iste('meshoptimizer');
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const V3 = THREE.Vector3, Q4 = THREE.Quaternion, M4 = THREE.Matrix4, D = 180 / Math.PI;
console.warn = () => {}; // FBXLoader doku uyarıları

// ---------- oyunun iskeleti ----------
const oEklem = (await io.read(path.join(KARAKTER, 'makehuman-erkek.glb'))).getRoot().listSkins()[0].listJoints();
const oAd = oEklem.map((n) => n.getName());
const oW = new Map(oEklem.map((n) => [n.getName(), new M4().fromArray(n.getWorldMatrix())]));
const oUst = new Map(oEklem.map((n) => [n.getName(), n.getParentNode()?.getName() ?? null]));
const oP = (ad) => new V3().setFromMatrixPosition(oW.get(ad));
const oQ = (ad) => { const p = new V3(), q = new Q4(), s = new V3(); oW.get(ad).decompose(p, q, s); return q; };

const ESLE = { pelvis: 'Bip01_Pelvis', spine_01: 'Bip01_Spine', spine_02: 'Bip01_Spine1', spine_03: 'Bip01_Spine2', neck_01: 'Bip01_Neck', head: 'Bip01_Head' };
const PARMAK = /^(thumb|index|middle|ring|pinky)_/;
for (const [y, Y] of [['l', 'L'], ['r', 'R']]) {
  for (const [o, r] of [['clavicle', 'Clavicle'], ['upperarm', 'UpperArm'], ['lowerarm', 'Forearm'], ['hand', 'Hand'], ['thigh', 'Thigh'], ['calf', 'Calf'], ['foot', 'Foot'], ['ball', 'Toe0']]) ESLE[`${o}_${y}`] = `Bip01_${Y}_${r}`;
  [['thumb', 0], ['index', 1], ['middle', 2], ['ring', 3], ['pinky', 4]].forEach(([p, n]) => {
    ESLE[`${p}_01_${y}`] = `Bip01_${Y}_Finger${n}`; ESLE[`${p}_02_${y}`] = `Bip01_${Y}_Finger${n}1`; ESLE[`${p}_03_${y}`] = `Bip01_${Y}_Finger${n}2`;
  });
}
const TUM = oAd.filter((a) => ESLE[a]); // üstten alta sıralı (iskelet sırası)
const KEMIK = TUM.filter((a) => !PARMAK.test(a)), EL = TUM.filter((a) => PARMAK.test(a));

const fbxOku = (yol) => { const b = fs.readFileSync(yol); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); };
const kemikleri = (g) => { const m = new Map(); g.traverse((o) => { if (/^Bip01/.test(o.name) && !m.has(o.name)) m.set(o.name, o); }); return m; };

// ---------- 1. avatar oyunun dinlenme duruşuna; kemik başına sabit ----------
const avatar = fbxOku(AVATAR);
let deri = null; avatar.traverse((o) => { if (o.isSkinnedMesh) deri ??= o; });
avatar.scale.setScalar(0.01); avatar.updateMatrixWorld(true);
const ab = new Map(deri.skeleton.bones.map((k) => [k.name, k]));
const aK = (ad) => ab.get(ESLE[ad]), aP = (ad) => aK(ad).getWorldPosition(new V3());
const ileri = (P) => Math.sign(P('ball_l').z - P('foot_l').z);
if (ileri(oP) !== ileri(aP)) throw new Error('avatar ters yöne bakıyor');
function dunyadaDondur(kemik, q) {
  const ust = kemik.parent.getWorldQuaternion(new Q4()), kendi = kemik.getWorldQuaternion(new Q4());
  kemik.quaternion.copy(ust.invert().multiply(q.clone().multiply(kendi)));
  kemik.updateMatrixWorld(true);
}
for (const y of ['l', 'r']) {
  const sira = [[`upperarm_${y}`, `lowerarm_${y}`], [`lowerarm_${y}`, `hand_${y}`], [`hand_${y}`, `middle_01_${y}`, `index_01_${y}`, `pinky_01_${y}`]];
  for (const p of ['thumb', 'index', 'middle', 'ring', 'pinky']) sira.push([`${p}_01_${y}`, `${p}_02_${y}`], [`${p}_02_${y}`, `${p}_03_${y}`]);
  sira.push([`thigh_${y}`, `calf_${y}`], [`calf_${y}`, `foot_${y}`]);
  for (const [b, c, i, p] of sira) {
    const dG = oP(c).sub(oP(b)).normalize(), dA = aP(c).sub(aP(b)).normalize();
    dunyadaDondur(aK(b), new Q4().setFromUnitVectors(dA, dG));
    if (i) {
      const duz = (v) => v.addScaledVector(dG, -v.dot(dG)).normalize();
      const u = duz(oP(p).sub(oP(i))), w = duz(aP(p).sub(aP(i)));
      dunyadaDondur(aK(b), new Q4().setFromAxisAngle(dG, Math.atan2(dG.dot(new V3().crossVectors(w, u)), w.dot(u))));
    }
  }
}
const SABIT = new Map(TUM.map((ad) => [ad, aK(ad).getWorldQuaternion(new Q4()).invert().multiply(oQ(ad))]));

// ---------- 2. klipler ----------
fs.mkdirSync(KAYNAK, { recursive: true });
await Promise.all([...KLIPLER, ...GECISLER, ...OTUR].map(async ({ kaynak }) => {
  const yol = path.join(KAYNAK, `${kaynak}.fbx`);
  if (fs.existsSync(yol)) return;
  const y = await fetch(`${DEPO}${YON[kaynak.slice(0, 6)]}/${kaynak}.max.fbx`);
  if (!y.ok) throw new Error(`${kaynak} indirilemedi (${y.status})`);
  fs.writeFileSync(yol, Buffer.from(await y.arrayBuffer()));
}));

const parcalar = []; let bayt = 0;
const yaz = (dizi) => { const b = Buffer.from(dizi.buffer, dizi.byteOffset, dizi.byteLength); const yer = bayt; parcalar.push(b); bayt += b.length; const d = (4 - (bayt % 4)) % 4; if (d) { parcalar.push(Buffer.alloc(d)); bayt += d; } return yer; };
const yuvarla = (x, n = 4) => +x.toFixed(n);
const cikti = [], rapor = [];
let elDur = null, elKos = null;

for (const tanim of KUME === 'otur' ? [] : KLIPLER) {
  const g = fbxOku(path.join(KAYNAK, `${tanim.kaynak}.fbx`));
  const klip = g.animations.sort((a, b) => b.tracks.length - a.tracks.length)[0];
  g.scale.setScalar(0.01);
  const kb = kemikleri(g), kK = (ad) => kb.get(ESLE[ad]);
  const eksik = TUM.filter((a) => !kK(a)); if (eksik.length) throw new Error(`${tanim.kaynak}: kemik yok ${eksik.join(' ')}`);
  const mk = new THREE.AnimationMixer(g); mk.clipAction(klip).play();
  const T = klip.duration, n = Math.round(T * tanim.ks); // n aralık, n + 1 kare (son kare = ilk kare)
  const oku = (t) => {
    mk.setTime(Math.min(t, T * 0.999999)); g.updateMatrixWorld(true);
    const dq = new Map(TUM.map((ad) => [ad, kK(ad).getWorldQuaternion(new Q4()).multiply(SABIT.get(ad))]));
    return { dq, P: (ad) => kK(ad).getWorldPosition(new V3()) };
  };
  const kare = [];
  for (let i = 0; i <= n; i++) {
    const { dq, P } = oku((T * i) / n);
    kare.push({ dq, pelvis: P('pelvis'), foot_l: P('foot_l'), foot_r: P('foot_r'), ball_l: P('ball_l'), ball_r: P('ball_r'), thigh_l: P('thigh_l'), calf_l: P('calf_l'), hand_l: P('hand_l'), lowerarm_l: P('lowerarm_l'), upperarm_l: P('upperarm_l') });
  }
  const bacak = kare[0].thigh_l.distanceTo(kare[0].calf_l) + kare[0].calf_l.distanceTo(kare[0].foot_l);
  const loko = tanim.tur === 'loko';

  // denetim: oyun iskeletindeki uzuv yönü kaynaktakiyle aynı mı (dinlenme yönü · dünya dönüşü)
  let sapma = 0;
  for (const [u, a] of [['thigh_l', 'calf_l'], ['calf_l', 'foot_l'], ['upperarm_l', 'lowerarm_l'], ['lowerarm_l', 'hand_l']]) {
    const yerel = oP(a).sub(oP(u)).normalize().applyQuaternion(oQ(u).invert());
    for (const k of kare) sapma = Math.max(sapma, yerel.clone().applyQuaternion(k.dq.get(u)).angleTo(k[a].clone().sub(k[u])) * D);
  }

  // kalça yolu: ilerleme çıkarılır; durmada iki bileğin ortasına göre
  const hizV = kare[n].pelvis.clone().sub(kare[0].pelvis).divideScalar(T);
  const orta = new V3();
  if (loko) { for (let i = 0; i < n; i++) orta.add(kare[i].pelvis.clone().addScaledVector(hizV, (-T * i) / n)); orta.divideScalar(n); }
  else orta.addVectors(kare[0].foot_l, kare[0].foot_r).multiplyScalar(0.5);
  const kalca = new Float32Array((n + 1) * 3);
  for (let i = 0; i <= n; i++) {
    const p = kare[i].pelvis.clone().addScaledVector(loko ? hizV : new V3(), (-T * i) / n);
    kalca.set([(p.x - orta.x) / bacak, p.y / bacak, (p.z - orta.z) / bacak], i * 3);
  }
  kalca.copyWithin(n * 3, 0, 3);

  // yerel dönüşler (Int16); işaret bir önceki kareyle aynı yarıda tutulur
  const don = new Int16Array(KEMIK.length * (n + 1) * 4);
  KEMIK.forEach((ad, b) => {
    const ust = oUst.get(ad); let once = null;
    for (let i = 0; i <= n; i++) {
      const k = kare[i === n ? 0 : i]; // döngü tam kapansın
      const uq = k.dq.get(ust) ?? oQ('Root');
      const q = uq.clone().invert().multiply(k.dq.get(ad)).normalize();
      if (once && once.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
      once = q;
      don.set([q.x, q.y, q.z, q.w].map((x) => Math.round(x * 32767)), (b * (n + 1) + i) * 4);
    }
  });

  // gevşek el: parmakların yerel dönüşü (durma ve orta koşunun ilk karesi)
  const elYerel = () => Object.fromEntries(EL.map((ad) => [ad, kare[0].dq.get(oUst.get(ad)).clone().invert().multiply(kare[0].dq.get(ad)).normalize().toArray().map((x) => yuvarla(x))]));
  if (tanim.ad === 'bekle_1') elDur = elYerel();
  if (tanim.ad === 'kos_orta') elKos = elYerel();

  const kayit = { ad: tanim.ad, kaynak: tanim.kaynak, tur: tanim.tur, sure_s: yuvarla(T), kare: n + 1, don: yaz(don), kalca: yaz(kalca) };
  if (loko) {
    // ayak kalçanın altından geçerken (geriye giderken) orta basış; basış: ayak yerin 3 cm (parmak 1,5 cm) içinde ilk kare
    const N = 240, s = [];
    for (let i = 0; i < N; i++) { const { P } = oku((T * i) / N); s.push({ p: P('pelvis').z, l: P('foot_l'), r: P('foot_r'), lt: P('ball_l').y, rt: P('ball_r').y }); }
    const ayak = (f, t) => {
      const y0 = Math.min(...s.map((k) => k[f].y)), t0 = Math.min(...s.map((k) => k[t]));
      const yerde = s.map((k) => k[f].y < y0 + 0.03 || k[t] < t0 + 0.015);
      const gec = s.findIndex((k, i) => { const o = s[(i + N - 1) % N]; const a = k[f].z - k.p, b = o[f].z - o.p; return yerde[i] && b > 0 && a <= 0 && b - a < 0.2; });
      if (gec < 0) throw new Error(`${tanim.kaynak}: orta basış bulunamadı`);
      let bas = gec; while (yerde[(bas + N - 1) % N] && gec - bas < N * 0.6) bas--;
      let bit = gec; while (yerde[(bit + 1) % N] && bit - gec < N * 0.6) bit++;
      return { gec: gec / N, bas: bas / N, bit: bit / N };
    };
    const L = ayak('l', 'lt'), R = ayak('r', 'rt');
    const m1 = (x) => ((x % 1) + 1) % 1;
    kayit.kosu = tanim.kosu;
    kayit.hiz_bacak = yuvarla(hizV.z / bacak);      // hız / bacak boyu (1/sn)
    kayit.faz_kay = yuvarla(m1(L.gec - 0.25));      // klip fazı = ortak faz + faz_kay
    kayit.basis = [yuvarla(m1(L.bas - L.gec + 0.25)), yuvarla(m1(R.bas - L.gec + 0.25))]; // ayakların yere değdiği ortak faz
    kayit.yerde = [yuvarla(L.bit - L.bas), yuvarla(R.bit - R.bas)];
    kayit.sag_gec = yuvarla(m1(R.gec - L.gec + 0.25));
  }
  cikti.push(kayit);
  rapor.push(`${tanim.ad.padEnd(11)} ${tanim.kaynak.padEnd(18)} ${T.toFixed(2)} sn ${n + 1} kare · uzuv yönü sapması ${sapma.toFixed(2)}°` + (loko ? ` · hız ${hizV.z.toFixed(2)} m/s · basış ${kayit.basis} yerde ${kayit.yerde} sağ orta ${kayit.sag_gec}` : ''));
}

// ---------- 2b. geçişler ----------
const yumusat = (d, s) => { const R = Math.ceil(s * 3); return d.map((_, i) => { let t = 0, a = 0; for (let k = -R; k <= R; k++) { const j = Math.min(d.length - 1, Math.max(0, i + k)), w = Math.exp(-0.5 * (k / s) ** 2); t += d[j] * w; a += w; } return t / a; }); };
const dondurY = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), z * Math.cos(a) - x * Math.sin(a)]; // [x, z] y ekseni çevresinde a kadar
const esAd = (ad) => ad.replace(/_([lr])$/, (_, y) => (y === 'l' ? '_r' : '_l'));
const yansit = (q) => new Q4(q.x, -q.y, -q.z, q.w); // x = 0 düzleminde ayna
for (const tanim of KUME === 'otur' ? [] : GECISLER) {
  const g = fbxOku(path.join(KAYNAK, `${tanim.kaynak}.fbx`)), klip = g.animations.sort((a, b) => b.tracks.length - a.tracks.length)[0];
  g.scale.setScalar(0.01);
  const kb = kemikleri(g), kK = (ad) => kb.get(ESLE[ad]), mk = new THREE.AnimationMixer(g); mk.clipAction(klip).play();
  const T = klip.duration, ks = 30, n = Math.round(T * ks), kare = [];
  for (let i = 0; i <= n; i++) {
    mk.setTime(Math.min((T * i) / n, T * 0.999999)); g.updateMatrixWorld(true);
    const P = (ad) => kK(ad).getWorldPosition(new V3());
    kare.push({ dq: new Map(KEMIK.map((ad) => [ad, kK(ad).getWorldQuaternion(new Q4()).multiply(SABIT.get(ad))])), p: P('pelvis'), l: P('foot_l'), r: P('foot_r'), bl: P('ball_l'), br: P('ball_r'), hl: P('thigh_l'), hr: P('thigh_r'), cl: P('calf_l') });
  }
  const bacak = kare[0].hl.distanceTo(kare[0].cl) + kare[0].cl.distanceTo(kare[0].l);
  // dönme: kalça çizgisinin yönü, yumuşatılmış ve hep aynı yöne (düz kayıtlarda 0)
  let yaw = kare.map(() => 0);
  if (tanim.cins === 'don') {
    let u = 0, once = null; const yon = Math.sign(tanim.aci);
    yaw = kare.map((k) => { const a = Math.atan2(-(k.hl.z - k.hr.z), k.hl.x - k.hr.x); if (once !== null) u += Math.atan2(Math.sin(a - once), Math.cos(a - once)); once = a; return u; });
    yaw = yumusat(yaw, 0.09 * ks); const y0 = yaw[0]; let enc = 0;
    yaw = yaw.map((a) => yon * (enc = Math.max(enc, yon * (a - y0))));
  }
  // kök yolu: kalçanın yolu (düz kayıtlarda yalnız ileri ve hep ileri); başta (duruşta sonda) iki bileğin ortası kökün altında
  const uc = tanim.cins === 'dur' ? kare[n] : kare[0], ox = (uc.l.x + uc.r.x) / 2 - uc.p.x, oz = (uc.l.z + uc.r.z) / 2 - uc.p.z;
  let X = kare.map((k, i) => { const [a] = dondurY(ox, oz, yaw[i]); return k.p.x + a; }), Z = kare.map((k, i) => { const [, b] = dondurY(ox, oz, yaw[i]); return k.p.z + b; });
  if (tanim.cins === 'don') { X = yumusat(X, 0.05 * ks); Z = yumusat(Z, 0.05 * ks); }
  else { X = X.map(() => (uc.l.x + uc.r.x) / 2); Z = yumusat(Z, 0.03 * ks); let enc = -Infinity; Z = Z.map((z) => (enc = Math.max(enc, z))); }
  const ileri = [0], yan = [0];
  for (let i = 1; i <= n; i++) { const [a, b] = dondurY(X[i] - X[i - 1], Z[i] - Z[i - 1], -(yaw[i] + yaw[i - 1]) / 2); yan.push(yan[i - 1] + a / bacak); ileri.push(ileri[i - 1] + b / bacak); }
  // basan ayak: ucu ya da topuğu alçak ve yerinde duruyor (alçaktan savrulan ayak sayılmaz); tek karelik boşluk ve kıpırtı silinir
  const basiyor = [['l', 'bl'], ['r', 'br']].map(([a, b]) => {
    const ya = Math.min(...kare.map((k) => k[a].y)), yb = Math.min(...kare.map((k) => k[b].y));
    const hiz = (nokta, i) => { const p = kare[Math.max(0, i - 1)][nokta], q = kare[Math.min(n, i + 1)][nokta]; return Math.hypot(q.x - p.x, q.z - p.z) * n / T / (Math.min(n, i + 1) - Math.max(0, i - 1)); };
    const d = kare.map((k, i) => (k[b].y < yb + 0.025 && hiz(b, i) < 0.4) || (k[a].y < ya + 0.025 && hiz(a, i) < 0.4));
    return d.map((x, i) => (i && i < n && d[i - 1] === d[i + 1] ? d[i - 1] : x));
  });
  for (const ayna of [false, true]) {
    const s = ayna ? -1 : 1, kalca = new Float32Array((n + 1) * 3), kok = new Float32Array((n + 1) * 3), don = new Int16Array(KEMIK.length * (n + 1) * 4);
    const W = kare.map((k, i) => {
      const geri = new Q4().setFromAxisAngle(new V3(0, 1, 0), -yaw[i]), m = new Map(KEMIK.map((ad) => [ad, geri.clone().multiply(k.dq.get(ad))]));
      return ayna ? new Map(KEMIK.map((ad) => [ad, yansit(m.get(esAd(ad)).clone().multiply(oQ(esAd(ad)).invert())).multiply(oQ(ad))])) : m;
    });
    for (let i = 0; i <= n; i++) {
      const [a, b] = dondurY(kare[i].p.x - X[i], kare[i].p.z - Z[i], -yaw[i]);
      kalca.set([(s * a) / bacak, kare[i].p.y / bacak, b / bacak], i * 3);
      kok.set([ileri[i], s * yan[i], s * yaw[i]], i * 3);
    }
    KEMIK.forEach((ad, b) => {
      let once = null;
      const yerel = W.map((m) => {
        const q = (m.get(oUst.get(ad)) ?? oQ('Root')).clone().invert().multiply(m.get(ad)).normalize();
        if (once && once.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w);
        return (once = q);
      });
      const bil = ['x', 'y', 'z', 'w'].map((e) => { const d = yerel.map((q) => q[e]); return tanim.yumusak ? yumusat(d, tanim.yumusak) : d; });
      for (let i = 0; i <= n; i++) { const u = Math.hypot(...bil.map((d) => d[i])); don.set(bil.map((d) => Math.round((d[i] / u) * 32767)), (b * (n + 1) + i) * 4); }
    });
    cikti.push({ ad: tanim.ad + (ayna ? '_a' : ''), kaynak: tanim.kaynak, tur: 'gecis', cins: tanim.cins, kosu: !!tanim.kosu, sure_s: yuvarla(T), kare: n + 1, don: yaz(don), kalca: yaz(kalca), kok: yaz(kok), basan: kare.map((_, i) => (basiyor[ayna ? 1 : 0][i] ? 1 : 0) + (basiyor[ayna ? 0 : 1][i] ? 2 : 0)).join('') }); // basan: kare başına 1 sol, 2 sağ, 3 ikisi
  }
  const sat = (d, k) => d.filter((_, i) => i % 3 === 0).map((x) => String(Math.round(x * k)).padStart(4)).join('');
  rapor.push(`${tanim.ad} ${tanim.kaynak} ${T.toFixed(2)} sn (sütun 0,1 sn)\n  dönme° ${sat(yaw, D)}\n  ileri  ${sat(ileri, bacak * 100)}\n  yana   ${sat(yan, bacak * 100)}\n  sol    ${basiyor[0].filter((_, i) => i % 3 === 0).map((b) => (b ? '   ▄' : '   .')).join('')}\n  sağ    ${basiyor[1].filter((_, i) => i % 3 === 0).map((b) => (b ? '   ▄' : '   .')).join('')}`);
}

if (KUME !== 'otur') {
  const json = {
    kaynak: 'Microsoft Rocketbox (MIT), github.com/microsoft/Microsoft-Rocketbox; araclar/hareket-donustur.mjs ile oyunun iskeletine aktarıldı',
    kemikler: KEMIK,
    el: { dur: elDur, kos: elKos },
    klipler: cikti,
  };
  fs.writeFileSync(path.join(KARAKTER, 'hareket.json'), `${JSON.stringify(json)}\n`);
  fs.writeFileSync(path.join(KARAKTER, 'hareket.bin'), Buffer.concat(parcalar));
  console.log(rapor.join('\n'));
  console.log(`hareket.bin ${Math.round(bayt / 1024)} KB · hareket.json ${Math.round(fs.statSync(path.join(KARAKTER, 'hareket.json')).size / 1024)} KB`);
}

// ---------- 3. oturan kişi ----------
if (KUME !== 'yaya') {
  parcalar.length = 0; bayt = 0;
  const GOVDE = ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'], KOL = ['clavicle', 'upperarm', 'lowerarm', 'hand'], KOLLAR = ['l', 'r'].flatMap((y) => KOL.map((k) => `${k}_${y}`));
  const yum = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const klipler = [];
  for (const tanim of OTUR) {
    const g = fbxOku(path.join(KAYNAK, `${tanim.kaynak}.fbx`)), klip = g.animations.sort((a, b) => b.tracks.length - a.tracks.length)[0];
    g.scale.setScalar(0.01);
    const kb = kemikleri(g), mk = new THREE.AnimationMixer(g); mk.clipAction(klip).play();
    const T = klip.duration, N = Math.round(T * tanim.ks), kare = [];
    for (let i = 0; i <= N; i++) {
      mk.setTime(Math.min((T * i) / N, T * 0.999999)); g.updateMatrixWorld(true);
      const dq = new Map([...GOVDE, ...KOLLAR, ...EL].map((ad) => [ad, kb.get(ESLE[ad]).getWorldQuaternion(new Q4()).multiply(SABIT.get(ad))])), P = (ad) => kb.get(ESLE[ad]).getWorldPosition(new V3());
      // gövde ve baş: üst kemiğe göre; spine_01 dünyaya göre (ayakta kalça da sallanır, oturanda kalça sabit)
      const yerel = Object.fromEntries([...GOVDE, ...KOLLAR, ...EL].map((ad) => [ad, ad === 'spine_01' ? dq.get(ad) : dq.get(oUst.get(ad)).clone().invert().multiply(dq.get(ad)).normalize()]));
      const w = ['l', 'r'].map((y) => { const s = P(`upperarm_${y}`), d = P(`lowerarm_${y}`), e = P(`hand_${y}`); return 1 - yum(0.62, 0.80, (s.y - e.y) / (s.distanceTo(d) + d.distanceTo(e))); });
      kare.push({ yerel, w });
    }
    // ağırlık iki yana ~0,2 sn yumuşatılır: el kalkmadan az önce başlar, indikten az sonra biter
    const R = Math.round(0.2 * tanim.ks), ag = kare.map((_, i) => [0, 1].map((y) => { let t = 0, n = 0; for (let k = -R; k <= R; k++) { const c = kare[i + k]; if (c) { const u = R + 1 - Math.abs(k); t += c.w[y] * u; n += u; } } return t / n; }));
    const araliklar = [];
    if (tanim.tur !== 'konus') araliklar.push([0, N]);
    else {
      const pay = Math.round(0.15 * tanim.ks); let bas = -1, bos = 0;
      for (let i = 0; i <= N; i++) {
        const acik = Math.max(...ag[i]) > 0.02;
        if (acik) { if (bas < 0) bas = i; bos = 0; }
        if (bas >= 0 && (!acik || i === N) && (++bos > 0.5 * tanim.ks || i === N)) {
          const son = i - bos + 1, tepe = Math.max(...ag.slice(bas, son + 1).flat());
          if (tepe > 0.55 && son - bas > 0.9 * tanim.ks && bas > pay && son < N - pay) araliklar.push([bas - pay, son + pay]);
          bas = -1; bos = 0;
        }
      }
    }
    araliklar.forEach(([a, b], no) => {
      const n = b - a + 1, dilim = kare.slice(a, b + 1), don = new Int16Array((GOVDE.length + KOLLAR.length) * n * 4), agir = new Uint8Array(n * 2);
      let enBuyuk = 0;
      [...GOVDE, ...KOLLAR].forEach((ad, k) => {
        const ilk = dilim[0].yerel[ad], ort = new Q4(0, 0, 0, 0);
        for (const c of dilim) { const q = c.yerel[ad], s = q.dot(ilk) < 0 ? -1 : 1; ort.set(ort.x + q.x * s, ort.y + q.y * s, ort.z + q.z * s, ort.w + q.w * s); }
        ort.normalize(); const ters = ort.clone().invert(); let once = null;
        dilim.forEach((c, i) => {
          const q = GOVDE.includes(ad) ? ters.clone().multiply(c.yerel[ad]).normalize() : c.yerel[ad].clone();
          if (GOVDE.includes(ad) && q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w);
          if (once && once.dot(q) < 0) q.set(-q.x, -q.y, -q.z, -q.w); once = q;
          if (GOVDE.includes(ad)) enBuyuk = Math.max(enBuyuk, 2 * Math.acos(Math.min(1, Math.abs(q.w))) * D);
          don.set([q.x, q.y, q.z, q.w].map((x) => Math.round(x * 32767)), (k * n + i) * 4);
        });
      });
      ag.slice(a, b + 1).forEach((w, i) => { agir[i * 2] = Math.round(w[0] * 255); agir[i * 2 + 1] = Math.round(w[1] * 255); });
      const elDon = new Int16Array(EL.length * 4);
      EL.forEach((e, k) => {
        const y = /_l$/.test(e) ? 0 : 1, ilk = dilim[0].yerel[e], t = new Q4(0, 0, 0, 0);
        dilim.forEach((c, i) => { const q = c.yerel[e], s = (q.dot(ilk) < 0 ? -1 : 1) * (ag[a + i][y] ** 2 + 1e-4); t.set(t.x + q.x * s, t.y + q.y * s, t.z + q.z * s, t.w + q.w * s); });
        t.normalize(); elDon.set([t.x, t.y, t.z, t.w].map((x) => Math.round(x * 32767)), k * 4);
      });
      const ad = araliklar.length > 1 || tanim.tur === 'konus' ? `${tanim.ad}_${no + 1}` : tanim.ad;
      klipler.push({ ad, kaynak: tanim.kaynak, tur: tanim.tur, sure_s: yuvarla((n - 1) / tanim.ks * (T / (N / tanim.ks))), kare: n, don: yaz(don), agir: yaz(agir), el: yaz(elDon) });
      const goz = (y) => ag.slice(a, b + 1).filter((_, i) => i % Math.ceil(tanim.ks / 3) === 0).map((w) => Math.min(9, Math.round(w[y] * 9))).join('').slice(0, 60);
      console.log(`${ad.padEnd(12)} ${(a / tanim.ks).toFixed(1).padStart(5)}–${(b / tanim.ks).toFixed(1).padEnd(5)} (${(n / tanim.ks).toFixed(1)} sn) gövde/baş en çok ${enBuyuk.toFixed(0)}°  sol ${goz(0)}  sağ ${goz(1)}`);
    });
  }
  const j = { kaynak: 'Microsoft Rocketbox (MIT), github.com/microsoft/Microsoft-Rocketbox; araclar/hareket-donustur.mjs otur', govde: GOVDE, kollar: KOLLAR, parmaklar: EL, klipler };
  fs.writeFileSync(path.join(KARAKTER, 'hareket-otur.json'), `${JSON.stringify(j)}\n`);
  fs.writeFileSync(path.join(KARAKTER, 'hareket-otur.bin'), Buffer.concat(parcalar));
  console.log(`hareket-otur.bin ${Math.round(bayt / 1024)} KB · ${klipler.length} klip`);
}
