// GLB oyuncu karakterleri ve karakter seçimi.
//   glbVeri(ad, mobil) → Promise<{ gltf, bilgi }>: tek sefer indirilir, yaya ve sürücü (glb-surucu.js) aynı veriden
//     SkeletonUtils.clone ile kopya alır (geometri, malzeme ve doku ortak; kopyalar bırakılırken bunlar silinmez).
//   glbKarakterOlustur({ ad, mobil }) → { grup, animasyon(dt, { hiz, kosuyor, havada, adimCb, zeminY }), ozellikler,
//     hazir, birak }. grup hemen döner, model yüklenince içine eklenir; hazir yüklenemezse reddedilir.
//     Hareket (2026-12-18, gerçekçi yürüyüş): 1,8 m/s'ye kadar yalnız yürüme, 2,4 m/s'den sonra yalnız koşu; arada dar
//     bir geçiş (insan ~2 m/s'de yürümeden koşuya geçer; iki yürüyüşün karışımı "seken" bir adım verir). Koşu klibi
//     zamanda bükülür (bilgi.yuruyus): ayak yerdeyken klip, ayağın geriye kayma hızı oyuncunun hızına eşit olacak
//     hızda oynar, havadaki kısım gerçek adım sıklığına (3 m/s'de ~157, 5,6 m/s'de ~170 adım/dk) sığdırılır; kalçanın
//     inip çıkması kısılır. Dönüşte gövde içe yatar, hızlanırken ve yokuşta öne eğilir, baş dönüşün içine bakar;
//     dururken dönünce ayaklar sırayla kalkıp yeni yerine basar. yuruyus bilgisi olmayan modelde eski düzen: yuru /
//     kos / hizli_kos hıza göre karışır ve ortak bir adım fazıyla sürülür (basan_kare_oran). Durma
//     klibi kullanılmaz (yumruklar sıkılı, bacaklar açık, kasıntı): durunca modelin dinlenme duruşundan kurulan rahat
//     duruş görünür (kollar yanda, eller gevşek), üstüne nefes, ağırlık aktarma ve bakınma. Eller her durumda gevşer.
//     Ayaklar yere kilitlenir (iskelet-ik.js): basan ayak bırakılana dek yerinde kalır (kayma yok), hiçbir ayak zeminin
//     altına inmez (gömülme yok). Havada koşu klibinin uçuş anı dondurulur.
//   secimliKarakterKur(cizim) → aynı arayüz + sec(kod), onYukle(ctx): çizim karakterin (oyuncu-karakter.js) grubuna
//     GLB'yi ekler, seçime göre birini gösterir. onYukle açılıştan sonra boşta modeli indirir, gölgelendiricilerini
//     derler ve dokularını yükler; yaya kipine ilk geçişteki donma (~650 ms) bunu önler.
//   Seçim: ?karakter=cizim|makehuman > localStorage 'oyuncuKarakter' > 'makehuman'. Yüklenemezse çizim.
//   secimDurumu.kod: anlık seçim (sürücü her karede okur; menüden değişince güncellenir).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { dunyaKonum, dunyadaDondur, dunyadaOtele, yonelt, ikiKemikIK } from './iskelet-ik.js';

export const KARAKTER_SECENEKLERI = [
  { kod: 'cizim', ad: 'Çizim' },
  { kod: 'makehuman', ad: 'MakeHuman' },
];
const GLB = {
  makehuman: { dosya: 'makehuman-erkek', mobilAyri: false },
  apo: { dosya: 'apo', mobilAyri: false }, // çay ocağındaki Apo (oturan-oyuncu.js karakter: 'apo'); oyuncu seçeneği değil
};
const ANAHTAR = 'oyuncuKarakter', VARSAYILAN = 'makehuman', OLAY = 'oyuncukarakter';
const gecerli = (k) => KARAKTER_SECENEKLERI.some((s) => s.kod === k);

export function karakterSecimi() {
  try { const u = new URLSearchParams(location.search).get('karakter'); if (gecerli(u)) return u; } catch { /* yok */ }
  try { const k = localStorage.getItem(ANAHTAR); if (gecerli(k)) return k; } catch { /* yok */ }
  return VARSAYILAN;
}
export const secimDurumu = { kod: karakterSecimi() };

// Ayarlar menüsü çağırır: kaydeder ve açık karakteri (yaya ve sürücü) hemen değiştirir.
export function karakterSecimiKaydet(kod) {
  if (!gecerli(kod)) return;
  try { localStorage.setItem(ANAHTAR, kod); } catch { /* gizli kip */ }
  secimDurumu.kod = kod;
  dispatchEvent(new CustomEvent(OLAY, { detail: kod }));
}

let yukleyiciP = null, iskeletP = null;
const yukleyici = () => (yukleyiciP ??= Promise.all([
  import('./lib/jsm/loaders/GLTFLoader.js'),
  import('./lib/jsm/libs/meshopt_decoder.module.js'),
]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => {
  const l = new GLTFLoader();
  l.setMeshoptDecoder(MeshoptDecoder);
  return l;
}));
const iskeletAraclari = () => (iskeletP ??= import('./lib/jsm/utils/SkeletonUtils.js'));

// Kabin kamerası için kesme küresi: merkezine (kabin gözü) uKesme.w'den yakın parçalardan yalnız kollar, eller ve bacaklar
// çizilir (köşe öznitelikleri kolTut ve bacakTut: kol/el/parmak ya da uyluk/baldır/ayak kemiklerinin deri ağırlıkları). Böylece
// sürücünün ensesi ve gövdesi kameranın önünde görünmez; dizler ve bacaklar direksiyonun altında görünür (2026-12-18). Kollar da gözün 33 cm yakınında kesilir: kesik
// omzun dibinde, kameranın hemen altında (görüş alanı dışında) kalır; direksiyon dönüp dirsek kalksa da kol ekranın
// kenarına kadar kesintisiz görünür. Küre dışındaki karakterler (yayalar) etkilenmez.
// Bütün GLB karakter malzemeleri ortak; w = 0 iken etkisiz (yaya ve dışarıdan görünüş).
export const KESME = { value: new THREE.Vector4(0, 0, 0, 0), sahip: null };
const KOL_TUT = /^(upperarm|lowerarm|hand|(index|middle|ring|pinky|thumb)_0[123])_[lr]$/;
// Bacaklar da kabinde çizilir (kullanıcı isteği, 2026-12-18): uyluk, baldır, ayak. Kesik kalça kıvrımında, görüş alanının altında
const BACAK_TUT = /^(thigh|calf|foot|ball)_[lr]$/;
function kolTutEkle(o) {
  const g = o.geometry, si = g?.attributes?.skinIndex, sw = g?.attributes?.skinWeight;
  if (!o.isSkinnedMesh || !si || !sw || g.attributes.kolTut) return;
  const tut = o.skeleton.bones.map((b) => KOL_TUT.test(b.name)), bac = o.skeleton.bones.map((b) => BACAK_TUT.test(b.name));
  const d = new Float32Array(si.count), e = new Float32Array(si.count);
  for (let i = 0; i < si.count; i++) {
    let t = 0, u = 0;
    for (const [k, w] of [[si.getX(i), sw.getX(i)], [si.getY(i), sw.getY(i)], [si.getZ(i), sw.getZ(i)], [si.getW(i), sw.getW(i)]]) {
      if (tut[k]) t += w;
      if (bac[k]) u += w;
    }
    d[i] = Math.min(1, Math.max(0, (t - 0.94) / 0.06)); // 0,5 ⇔ ağırlığın %97si kolda: koltuk altı ve omuz (tişört gövdesi) kesilir
    e[i] = Math.min(1, Math.max(0, (u - 0.45) / 0.3));  // 0,5 ⇔ ağırlığın %60'ı bacakta: kalça kıvrımına kadar
  }
  g.setAttribute('kolTut', new THREE.BufferAttribute(d, 1));
  g.setAttribute('bacakTut', new THREE.BufferAttribute(e, 1));
}
function kesmeEkle(m) {
  if (m.userData.kesme) return;
  m.userData.kesme = true;
  const onceki = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    onceki?.call(m, sh, r);
    sh.uniforms.uKesme = KESME;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float kolTut;\nattribute float bacakTut;\nvarying vec3 vKesmeDunya;\nvarying float vKolTut;\nvarying float vBacakTut;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvKesmeDunya = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvKolTut = kolTut;\nvBacakTut = bacakTut;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vKesmeDunya;\nvarying float vKolTut;\nvarying float vBacakTut;\nuniform vec4 uKesme;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (uKesme.w > 0.0) { float kd = distance(vKesmeDunya, uKesme.xyz); if (kd < uKesme.w && ((vKolTut < 0.5 && vBacakTut < 0.5) || kd < 0.33)) discard; }');
  };
  m.customProgramCacheKey = () => 'glb-karakter-kesme-v4';
  m.needsUpdate = true;
}

const veriler = new Map();
export function glbVeri(ad, mobil = AYAR.mobil) {
  const tanim = GLB[ad];
  if (!tanim) return Promise.reject(new Error(`bilinmeyen karakter: ${ad}`));
  const anahtar = `${ad}|${mobil && tanim.mobilAyri ? 'mobil' : 'pc'}`;
  if (!veriler.has(anahtar)) {
    const p = (async () => {
      const taban = new URL(`./modeller/karakter/${tanim.dosya}`, import.meta.url).href;
      const yanit = await fetch(`${taban}.json`);
      if (!yanit.ok) throw new Error(`${tanim.dosya}.json yok (${yanit.status})`);
      const bilgi = await yanit.json();
      const gltf = await (await yukleyici()).loadAsync(`${taban}${mobil && tanim.mobilAyri ? '-mobil' : ''}.glb`);
      gltf.scene.traverse((o) => { if (o.isMesh) { kolTutEkle(o); for (const m of [].concat(o.material)) kesmeEkle(m); } });
      return { gltf, bilgi };
    })();
    p.catch(() => veriler.delete(anahtar)); // sonra yeniden denenebilsin
    veriler.set(anahtar, p);
  }
  return veriler.get(anahtar);
}

// Yeni bir kopya: { model, klipler, bilgi, kemik{ad: Bone}, malzemeler, ucgen, cizim }
export async function glbKopya(ad, { mobil = AYAR.mobil, golge = true } = {}) {
  const [{ gltf, bilgi }, { clone }] = await Promise.all([glbVeri(ad, mobil), iskeletAraclari()]);
  const model = clone(gltf.scene);
  model.scale.setScalar(bilgi.olcek ?? 1);
  model.rotation.y = bilgi.yon_duzeltme_rad ?? 0;
  model.position.y = bilgi.taban_duzeltme_m ?? 0;
  const kemik = {}, malzemeler = new Set();
  let ucgen = 0, cizim = 0, ilkMesh = null;
  model.traverse((o) => {
    if (o.isBone) kemik[o.name] = o;
    if (!o.isMesh) return;
    o.castShadow = golge;
    o.receiveShadow = !mobil;
    o.frustumCulled = false; // iskeletli ağın sınır küresi dinlenme duruşundan; tek karakter, elemeye gerek yok
    ucgen += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
    cizim += Array.isArray(o.material) ? o.material.length : 1;
    for (const m of [].concat(o.material)) malzemeler.add(m);
    ilkMesh ??= o;
  });
  // ortam ışığı: oyunun ortam şiddeti kısık; çizim karakter gibi malzemede telafi edilir
  const ortamK = bilgi.ortam_carpani ?? 0.4;
  if (ilkMesh) {
    ilkMesh.onBeforeRender = (r, sahne) => {
      const env = sahne?.environment ?? null;
      const guc = env ? Math.min(1.1, Math.max(0.08, (sahne.environmentIntensity ?? 1) * 6)) : 0;
      for (const m of malzemeler) {
        if (!m.isMeshStandardMaterial) continue;
        if (!m.envMap !== !env) m.needsUpdate = true;
        m.envMap = env; m.envMapIntensity = guc * ortamK;
      }
    };
  }
  return { model, klipler: gltf.animations, bilgi, kemik, malzemeler, ucgen: Math.round(ucgen), cizim };
}

// Gölgelendiricileri derler ve dokuları GPU'ya yükler (ilk görünüşte donmasın). nesne görünmez olsa da derlenir.
export async function onDerle(nesne, ctx) {
  const r = ctx?.renderer;
  if (!r || !nesne) return;
  const gorunur = nesne.visible;
  nesne.visible = true;
  // ortam haritası ilk çizimde (onBeforeRender) bağlanıyor; derlemede de olsun ki program yeniden derlenmesin
  const env = ctx.sahne?.environment ?? null;
  if (env) nesne.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) if (m.isMeshStandardMaterial && !m.envMap) { m.envMap = env; m.needsUpdate = true; } });
  try {
    const p = r.compileAsync ? r.compileAsync(nesne, ctx.kamera, ctx.sahne) : (r.compile(nesne, ctx.kamera, ctx.sahne), null);
    nesne.visible = gorunur; // derleme listesi çağrı anında toplanır
    const dokular = new Set();
    nesne.traverse((o) => { if (o.isMesh) for (const m of [].concat(o.material)) for (const k of Object.keys(m)) if (m[k]?.isTexture) dokular.add(m[k]); });
    for (const d of dokular) r.initTexture?.(d);
    await p;
  } catch { /* eski tarayıcı: ilk çizimde derlenir */ } finally { nesne.visible = gorunur; }
}

const sat = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
const LOKO = ['yuru', 'kos', 'hizli_kos'];
const GECIS = [1.8, 2.4];   // m/s: yürüme → koşu geçiş bandı
const ZIPLA_K = 0.4;        // koşuda kalçanın inip çıkması bu oranda kalır (klip 25 cm, gerçek koşu 6–10 cm)
const ADIM_SURE = 0.26;     // dururken dönmede bir ayağın kalkıp basması (sn)

// Bükülmüş koşu: çıkış fazı f (0 = sol basış, 0,5 = sağ basış; her ayak D kadar yerde) → klip fazı
function bukulmus(b, f, D) {
  let u;
  if (f < D) u = b.a0 + (b.a1 - b.a0) * (f / D);
  else if (f < 0.5) u = b.a1 + (b.b0 - b.a1) * ((f - D) / (0.5 - D));
  else if (f < 0.5 + D) u = b.b0 + (b.b1 - b.b0) * ((f - 0.5) / D);
  else u = b.b1 + (b.a0 + 1 - b.b1) * ((f - 0.5 - D) / (0.5 - D));
  return ((u % 1) + 1) % 1;
}
const PARMAK = /^(index|middle|ring|pinky|thumb)_0[123]_[lr]$/;

// İzdüşen yumuşak gürültü (bakınma için): birkaç sinüsün toplamı, [-1, 1]
const gurultu = (t, s) => (Math.sin(t * 0.61 + s) * 0.5 + Math.sin(t * 1.37 + s * 2.1) * 0.3 + Math.sin(t * 0.23 + s * 3.7) * 0.2);

// Elin dinlenme (düz) ile klipteki yumruk arasında gevşek kıvrımı: { kemik: Quaternion }
export function gevsekEl(kemik, klipler, oran = 0.35) {
  const kaynak = klipler.find((c) => c.name === 'bekle') ?? klipler[0];
  const sonuc = new Map();
  for (const [ad, b] of Object.entries(kemik)) {
    if (!PARMAK.test(ad)) continue;
    const iz = kaynak?.tracks.find((t) => t.name === `${ad}.quaternion`);
    const q = b.quaternion.clone();
    if (iz) q.slerp(new THREE.Quaternion().fromArray(iz.values, 0), /^thumb/.test(ad) ? oran * 0.35 : oran); // başparmak az kıvrılır (yoksa "tamam" işareti gibi)
    sonuc.set(b, q);
  }
  return sonuc;
}

export function glbKarakterOlustur({ ad, mobil = AYAR.mobil } = {}) {
  const grup = new THREE.Group();
  grup.name = `oyuncu_glb_${ad}`;
  const ozellikler = { oyuncu: true, glb: ad, boy: 1.8, ucgen: 0, cizim: 0, yuklendi: false };
  let model = null, mixer = null, motor = null, birakildi = false;

  const hazir = (async () => {
    const k = await glbKopya(ad, { mobil });
    if (birakildi) throw new Error('bırakıldı');
    model = k.model;
    Object.assign(ozellikler, { boy: k.bilgi.boy_m ?? 1.8, ucgen: k.ucgen, cizim: k.cizim, kaynak: k.bilgi.kaynak });
    mixer = new THREE.AnimationMixer(model);
    motor = hareketMotoru(model, mixer, k);
    grup.add(model);
    motor.uygula(0.016, { hiz: 0 });
    ozellikler.yuklendi = true;
    return ozellikler;
  })();
  hazir.catch(() => {});

  function animasyon(dt, opts = {}) {
    if (motor) motor.uygula(dt, opts);
  }

  function birak() { // geometri/malzeme/doku ortak (glbVeri önbelleği): yalnız sahneden çıkar
    birakildi = true;
    if (mixer && model) { mixer.stopAllAction(); mixer.uncacheRoot(model); }
    if (model) grup.remove(model);
    model = mixer = motor = null;
  }

  return { grup, animasyon, ozellikler, hazir, birak, get model() { return model; } };
}

// Hız → klip ağırlıkları ve ortak faz; ardından rahat duruş, gevşek eller, nefes/bakınma ve ayak kilidi.
// bilgi: { adim_hizi_m_sn{yuru,kos,hizli_kos}, basan_kare_oran{klip:[sol,sag]} }
function hareketMotoru(model, mixer, { klipler, bilgi, kemik }) {
  const K = Object.fromEntries(klipler.map((c) => [c.name, c]));
  const eylem = (klip) => { const a = mixer.clipAction(klip); a.play(); a.setEffectiveWeight(0); return a; };
  const faz = (ad) => bilgi.basan_kare_oran?.[ad] ?? [0, 0.5];

  // --- Dinlenme duruşundan ölçümler ve rahat duruş hedefleri (eylemler bağlanmadan önce: model dinlenmede) ---
  const B = (ad) => kemik[ad];
  model.updateMatrixWorld(true);
  const modelTers = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const yerel = (o) => dunyaKonum(o).applyMatrix4(modelTers); // model uzayında konum
  const solX = Math.sign(yerel(B('upperarm_l')).x) || 1;
  const bilekY = (yerel(B('foot_l')).y + yerel(B('foot_r')).y) / 2; // ayak bileğinin tabandan yüksekliği
  const parmakY = B('ball_l') ? (yerel(B('ball_l')).y + yerel(B('ball_r')).y) / 2 : null; // ayak ucu ekleminin yüksekliği
  const el = gevsekEl(kemik, klipler, 0.32);
  const kolHedef = new Map(); // rahat duruşta kol kemiklerinin yerel dönüşleri
  {
    const yedek = new Map([...Object.values(kemik)].map((b) => [b, b.quaternion.clone()]));
    const mq = new THREE.Quaternion(); model.getWorldQuaternion(mq);
    const yon = (x, y, z) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(mq);
    for (const [y, s] of [['l', solX], ['r', -solX]]) {
      const ust = B(`upperarm_${y}`), alt = B(`lowerarm_${y}`), elb = B(`hand_${y}`), orta = B(`middle_01_${y}`);
      if (!ust || !alt || !elb) continue;
      const hedefNokta = (kem, d) => dunyaKonum(kem).add(d);
      yonelt(ust, alt, hedefNokta(ust, yon(s * 0.13, -1, 0.02)));
      yonelt(alt, elb, hedefNokta(alt, yon(s * 0.05, -1, 0.30)));
      if (orta) yonelt(elb, orta, hedefNokta(elb, yon(s * 0.02, -1, 0.20)));
      for (const b of [ust, alt, elb]) kolHedef.set(b, b.quaternion.clone());
    }
    for (const [b, q] of yedek) b.quaternion.copy(q);
    model.updateMatrixWorld(true);
  }
  // tanıtım çekimi (yalnız tanitim dalı): kollar bağlı düşünceli duruş (window.__kolBagli); dururken rahat duruşun yerine geçer.
  // Üst kollar aşağı, öne ve içe; ön kollar göğsün önünden karşı tarafa (sol üstte ve önde), eller karşı kolun altına
  // Ayar (globalThis.__kolBagliAyar) değişirse yeniden kurulur (dururken karıştırıcının çıktısı dinlenme duruşudur)
  const kolBagli = new Map();
  let bagAyar;
  const bagliKur = () => {
    bagAyar = globalThis.__kolBagliAyar;
    kolBagli.clear();
    model.updateMatrixWorld(true);
    const yedek = new Map([...Object.values(kemik)].map((b) => [b, b.quaternion.clone()]));
    const mq = new THREE.Quaternion(); model.getWorldQuaternion(mq);
    const yon = (x, y, z) => new THREE.Vector3(x, y, z).normalize().applyQuaternion(mq);
    const P = bagAyar ?? { l: [[-0.1, -1, 0.6], [-1, 0.3, 0.3], [-0.5, 0, -0.9]], r: [[-0.1, -1, 0.5], [-1, 0.15, 0.15], [-0.5, -0.1, -0.9]] };
    for (const [y, s] of [['l', solX], ['r', -solX]]) {
      const ust = B(`upperarm_${y}`), alt = B(`lowerarm_${y}`), elb = B(`hand_${y}`), orta = B(`middle_01_${y}`);
      if (!ust || !alt || !elb) continue;
      const [a, b, c] = P[y];
      yonelt(ust, alt, dunyaKonum(ust).add(yon(s * a[0], a[1], a[2])));
      yonelt(alt, elb, dunyaKonum(alt).add(yon(s * b[0], b[1], b[2])));
      if (orta) yonelt(elb, orta, dunyaKonum(elb).add(yon(s * c[0], c[1], c[2])));
      for (const k of [ust, alt, elb]) kolBagli.set(k, k.quaternion.clone());
    }
    for (const [b, q] of yedek) b.quaternion.copy(q);
    model.updateMatrixWorld(true);
  };
  bagliKur();
  let bagW = 0;

  const yb = bilgi.yuruyus ?? null, olcekM = bilgi.olcek ?? 1;
  const loko = LOKO.filter((ad) => K[ad] && bilgi.adim_hizi_m_sn?.[ad] > 0).map((ad) => {
    const v = bilgi.adim_hizi_m_sn[ad], T = K[ad].duration, a = eylem(K[ad]);
    a.timeScale = 0; // zaman elle sürülür
    const [sol, sag] = faz(ad);
    const kb = yb?.klipler?.[ad];
    const bukum = kb?.temas ? { a0: kb.temas[0][0], a1: kb.temas[0][1], b0: kb.temas[1][0], b1: kb.temas[1][1], Ls: kb.basis_boyu_m * olcekM, ort: kb.kalca_ort_m } : null;
    return { ad, v, T, L: v * T, sol, sagFaz: bukum ? 0.5 : (((sag - sol) % 1) + 1) % 1, a, w: 0, hedef: 0, bukum };
  }).sort((x, y) => x.v - y.v);
  if (!loko.length) throw new Error('yürüme klibi yok');
  // Gerçekçi düzen: bükülen koşu klibi ve yürüme klibi varsa (yoksa eski karışım)
  const kosK = loko.find((l) => l.bukum) ?? null;
  const yuruK = kosK ? loko.find((l) => !l.bukum && l.ad === 'yuru') ?? null : null;
  const yeniDuzen = !!(kosK && yuruK);
  const kalcaDin = yb?.kalca_dinlenme_m ?? null;

  // Zıplama: varsa 'zipla' klibi, yoksa koşu klibinin uçuş anı (sol basıştan ~0,3 döngü sonra) dondurulur
  let zipla = null, ziplaZaman = 0;
  if (K.zipla) { zipla = eylem(K.zipla); zipla.timeScale = 0; }
  else {
    const kaynak = loko.find((l) => l.ad === 'kos') ?? loko[loko.length - 1];
    const kl = K[kaynak.ad].clone(); kl.name = '__zipla';
    zipla = eylem(kl); zipla.timeScale = 0;
    ziplaZaman = ((kaynak.sol + 0.3) % 1) * kaynak.T;
  }

  // three PropertyMixer değer değişmediyse kemiğe yazmaz: üstüne eklenen düzeltmeler (rahat duruş, IK) birikmesin diye
  // her karede kemikler önce karıştırıcının son temiz çıktısına döndürülür, güncellemeden sonra yeni çıktı saklanır.
  const tumKemik = Object.values(kemik);
  const temiz = tumKemik.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone(), s: b.scale.clone() }));

  // Ayak kilidi durumu
  const bacaklar = ['l', 'r'].map((y) => ({ ust: B(`thigh_${y}`), alt: B(`calf_${y}`), uc: B(`foot_${y}`), parmak: B(`ball_${y}`), kilit: null, son: new THREE.Vector3(), w: 0, yon: 0, adimT: 0, adimBas: new THREE.Vector3() }))
    .filter((b) => b.ust && b.alt && b.uc);
  const _an = new THREE.Vector3(), _h = new THREE.Vector3(), _mq = new THREE.Quaternion(), _q = new THREE.Quaternion();
  const _fq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const _ex = new THREE.Vector3(), _ez = new THREE.Vector3(), _ey = new THREE.Vector3(0, 1, 0), _ofs = new THREE.Vector3();
  const _ms = new THREE.Vector3(), _pk = new THREE.Vector3();

  let f = 0, wLoko = 0, wHava = 0, havaT = 0, sonAdim = -1, zt = Math.random() * 100;
  let sonYon = null, sonV = null, wDon = 0, aOn = 0, egimSm = 0; // dönüş hızı (rad/sn), ileri ivme, zemin eğimi (yumuşatılmış)
  return {
    uygula(dt, opts = {}) {
      if (!(dt > 0)) dt = 0.0001;
      const adim = Math.min(0.1, dt);
      zt += adim;
      const v = Math.max(0, opts.hiz ?? 0), havada = !!opts.havada;
      const yk = (k) => 1 - Math.exp(-k * adim);

      let D = 0.5, r = 0; // D: koşuda bir ayağın yerde kaldığı döngü oranı; r: koşu ağırlığı (yürüme 0 → koşu 1)
      if (yeniDuzen) {
        r = sat((v - GECIS[0]) / (GECIS[1] - GECIS[0])); r = r * r * (3 - 2 * r);
        // koşu: ayak klipteki basış yolunu (Ls) v hızıyla alır; adım sıklığı hızla artar, uçuş en az %10 kalır
        const ts = kosK.bukum.Ls / Math.max(v, 0.5);
        const c = Math.min(sinir(2.62 + 0.09 * (v - 3), 2.3, 3.1), 0.9 / ts); // adım/sn
        D = ts * c / 2;
        if (v > 0.02) f = (f + adim * lerp(v / yuruK.L, c / 2, r)) % 1;
        for (const l of loko) l.hedef = l === yuruK ? 1 - r : l === kosK ? r : 0;
      } else {
        // eski düzen: v hangi iki klibin arasındaysa ikisi karışır
        let i0 = 0, i1 = 0, t = 0;
        if (v >= loko[loko.length - 1].v) { i0 = i1 = loko.length - 1; }
        else if (v > loko[0].v) {
          for (let i = 0; i < loko.length - 1; i++) if (v < loko[i + 1].v) { i0 = i; i1 = i + 1; t = (v - loko[i].v) / (loko[i + 1].v - loko[i].v); break; }
        }
        const L = lerp(loko[i0].L, loko[i1].L, t);
        if (v > 0.02) f = (f + adim * v / L) % 1;
        for (let i = 0; i < loko.length; i++) loko[i].hedef = i === i0 && i === i1 ? 1 : i === i0 ? 1 - t : i === i1 ? t : 0;
      }

      // hedef ağırlıklar ve yumuşatma (kalan ağırlık dinlenme duruşuna gider: three AnimationMixer özgün değeri karıştırır)
      wLoko += (sat((v - 0.05) / 0.55) - wLoko) * yk(v > 0.1 ? 9 : 6);
      wHava += ((havada ? 1 : 0) - wHava) * yk(havada ? 14 : 16);
      havaT = havada ? havaT + adim : 0;
      for (const l of loko) l.w += (l.hedef - l.w) * yk(10);
      const lokoTop = loko.reduce((s, l) => s + l.w, 0) || 1;
      const yer = 1 - wHava;
      for (const l of loko) {
        l.a.time = (yeniDuzen && l.bukum ? bukulmus(l.bukum, f, D) : (f + l.sol) % 1) * l.T;
        l.a.setEffectiveWeight(yer * wLoko * (l.w / lokoTop));
      }
      if (zipla) {
        zipla.time = K.zipla ? Math.min(K.zipla.duration * 0.999, havaT) : ziplaZaman;
        zipla.setEffectiveWeight(wHava);
      }
      for (let i = 0; i < tumKemik.length; i++) { const b = tumKemik[i], s = temiz[i]; b.quaternion.copy(s.q); b.position.copy(s.p); b.scale.copy(s.s); }
      mixer.update(adim);
      for (let i = 0; i < tumKemik.length; i++) { const b = tumKemik[i], s = temiz[i]; s.q.copy(b.quaternion); s.p.copy(b.position); s.s.copy(b.scale); }

      // --- rahat duruş + gevşek eller (yerel dönüşler) ---
      const wDur = yer * (1 - wLoko);
      if (globalThis.__kolBagliAyar !== bagAyar) bagliKur(); // kemikler şu an karıştırıcının temiz çıktısında
      for (const [b, q] of kolHedef) b.quaternion.slerp(q, wDur);
      bagW += ((globalThis.__kolBagli ? 1 : 0) - bagW) * Math.min(1, adim * 2.5); // tanıtım: kollar bağlı (yavaşça)
      if (bagW > 0.001) for (const [b, q] of kolBagli) b.quaternion.slerp(q, wDur * bagW);
      for (const [b, q] of el) b.quaternion.slerp(q, 0.8);

      // --- bundan sonrası dünya uzayında, model eksenleriyle ---
      model.parent?.updateWorldMatrix(true, false);
      model.updateMatrixWorld(true);
      model.matrixWorld.decompose(_p, _mq, _ms);
      _ex.set(1, 0, 0).applyQuaternion(_mq); _ez.set(0, 0, 1).applyQuaternion(_mq);
      const olcek = _ms.y || 1;

      // --- koşu: kalçanın inip çıkması kısılır, ortalaması ayakta duruşa yaklaşır (daha dik, daha az çömelik koşu).
      //     Ayaklar aşağıda IK ile klipteki yüksekliklerinde tutulur (dyKalca geri çıkarılır) ---
      let dyKalca = 0;
      if (yeniDuzen && kalcaDin !== null && B('pelvis')) {
        const wK = kosK.a.getEffectiveWeight();
        if (wK > 0.01) {
          const yRel = (dunyaKonum(B('pelvis'), _pk).y - _p.y) / olcek;
          dyKalca = ((kalcaDin - 0.045) + (yRel - kosK.bukum.ort) * ZIPLA_K - yRel) * wK * olcek;
          dunyadaOtele(B('pelvis'), _ofs.set(0, dyKalca, 0));
        }
      }

      // --- dönüş hızı, ileri ivme ve zemin eğimi (karakterin kendi hareketinden ölçülür) ---
      const yon = Math.atan2(_ez.x, _ez.z);
      let dYon = sonYon === null ? 0 : Math.atan2(Math.sin(yon - sonYon), Math.cos(yon - sonYon));
      if (Math.abs(dYon) / adim > 14) dYon = 0; // ışınlanma ya da kipe girişte yön atlaması
      sonYon = yon;
      wDon += (dYon / adim - wDon) * yk(7);
      const ivme = sonV === null ? 0 : (v - sonV) / adim; sonV = v;
      aOn += (sinir(ivme, -8, 8) - aOn) * yk(5);
      let egim = 0;
      if (opts.zeminY && !havada) {
        const e = 0.5 * olcek;
        egim = (opts.zeminY(_p.x + _ez.x * e, _p.z + _ez.z * e) - opts.zeminY(_p.x - _ez.x * e, _p.z - _ez.z * e)) / (2 * e);
        if (!Number.isFinite(egim)) egim = 0;
      }
      egimSm += (sinir(egim, -1.2, 1.2) - egimSm) * yk(4);

      // --- nefes, ağırlık aktarma, bakınma (dururken) ---
      const nefes = Math.sin(zt * (Math.PI * 2 / 4.3));
      const agirlik = Math.sin(zt * (Math.PI * 2 / 8.5)) * 0.8 + Math.sin(zt * 0.9) * 0.2;
      if (B('pelvis') && wDur > 0.01) {
        dunyadaOtele(B('pelvis'), _ofs.copy(_ex).multiplyScalar(0.014 * agirlik * wDur).addScaledVector(_ey, -0.012 * wDur));
        dunyadaDondur(B('pelvis'), _q.setFromAxisAngle(_ez, 0.022 * agirlik * wDur));
        if (B('spine_02')) dunyadaDondur(B('spine_02'), _q.setFromAxisAngle(_ez, -0.03 * agirlik * wDur));
      }
      if (B('spine_03')) dunyadaDondur(B('spine_03'), _q.setFromAxisAngle(_ex, -0.012 * nefes * (0.4 + 0.6 * wDur)));
      if (B('neck_01') && B('head') && wDur > 0.01) {
        const bak = gurultu(zt * 0.55, 1.3) * 0.2 * wDur, egil = gurultu(zt * 0.4, 5.1) * 0.05 * wDur;
        dunyadaDondur(B('neck_01'), _q.setFromAxisAngle(_ey, bak * 0.55));
        dunyadaDondur(B('head'), _q.setFromAxisAngle(_ey, bak * 0.45));
        dunyadaDondur(B('head'), _q.setFromAxisAngle(_ex, egil));
        if (bagW > 0.001) dunyadaDondur(B('head'), _q.setFromAxisAngle(_ex, 0.1 * bagW * wDur)); // tanıtım: düşünceli, baş hafif önde
      }

      // --- dönüşe eğilme (merkezcil ivme v·ω; yürürken az, koşarken çok), hızlanırken ve yokuş yukarı öne eğilme,
      //     baş dönüşün içine bakar ve ufku tutar ---
      const hareket = yer * wLoko;
      const yatis = sinir(Math.atan(v * wDon / 9.81) * (0.3 + 0.5 * r), -0.22, 0.22) * hareket;
      const oneEgil = sinir(aOn * 0.022, -0.07, 0.1) * hareket + sinir(Math.atan(egimSm) * 0.45, -0.05, 0.16) * (0.35 + 0.65 * hareket) * (1 - wHava);
      if (B('pelvis') && Math.abs(yatis) > 0.002) {
        // ω > 0: model +x yanına dönüyor → gövdenin üstü o yana yatar; kalça da içe kayar (ağırlık merkezi ayakların içinde)
        dunyadaDondur(B('pelvis'), _q.setFromAxisAngle(_ez, -yatis));
        dunyadaOtele(B('pelvis'), _ofs.copy(_ex).multiplyScalar(0.4 * Math.sin(yatis) * olcek));
      }
      if (B('spine_01') && Math.abs(oneEgil) > 0.002) dunyadaDondur(B('spine_01'), _q.setFromAxisAngle(_ex, oneEgil));
      if (B('neck_01') && B('head')) {
        const bak = sinir(wDon * 0.2, -0.5, 0.5) * (0.5 + 0.5 * hareket) * yer;
        if (Math.abs(bak) > 0.002) {
          dunyadaDondur(B('neck_01'), _q.setFromAxisAngle(_ey, bak * 0.45));
          dunyadaDondur(B('head'), _q.setFromAxisAngle(_ey, bak * 0.55));
        }
        if (Math.abs(yatis) > 0.002) dunyadaDondur(B('head'), _q.setFromAxisAngle(_ez, yatis * 0.6));
        if (Math.abs(oneEgil) > 0.002) dunyadaDondur(B('head'), _q.setFromAxisAngle(_ex, -oneEgil * 0.5));
      }

      // --- ayak kilidi: basan ayak yerinde kalır, hiçbir ayak zeminin altına inmez. Dururken dönünce (ya da durduktan
      //     sonra ayaklar duruş yerinden uzakta kaldıysa) ayaklar sırayla kalkıp yeni yerine basar ---
      const kokY = _p.y; // modelin tabanı (karakterin durduğu zemin)
      const hA = bilekY * olcek;
      const durus = !havada && wLoko < 0.35;
      for (const ay of bacaklar) {
        dunyaKonum(ay.uc, _an);
        const zemin = havada ? -Infinity : (opts.zeminY ? Math.min(kokY + 0.3, Math.max(kokY - 0.3, opts.zeminY(_an.x, _an.z))) : kokY);
        const yAsil = _an.y - dyKalca; // kalça kısılmadan önceki (klipteki) ayak yüksekliği
        const yuk = yAsil - zemin;
        const temas = !havada && yuk < hA + 0.035;
        if (ay.kilit) {
          const kay = Math.hypot(_an.x - ay.kilit.x, _an.z - ay.kilit.z);
          const don = Math.abs(Math.atan2(Math.sin(yon - ay.yon), Math.cos(yon - ay.yon)));
          if (durus && (don > 0.35 || kay > 0.12) && !bacaklar.some((o) => o !== ay && o.adimT > 0)) {
            ay.adimBas.copy(ay.son); ay.adimT = 1e-4; ay.kilit = null; ay.w = 0;
          } else if (havada || yuk > hA + 0.06 || kay > 0.3 || don > 0.6) ay.kilit = null;
        }
        if (ay.adimT > 0) {
          // adım: eski basış yerinden animasyondaki yere, yay çizerek
          ay.adimT += adim;
          const s = Math.min(1, ay.adimT / ADIM_SURE), e = s * s * (3 - 2 * s);
          _h.set(lerp(ay.adimBas.x, _an.x, e), Math.max(yAsil, zemin + hA) + 0.06 * olcek * Math.sin(Math.PI * s), lerp(ay.adimBas.z, _an.z, e));
          if (s >= 1 || havada) ay.adimT = 0;
        } else {
          if (temas && !ay.kilit) { ay.kilit = ay.son.copy(_an); ay.yon = yon; }
          ay.w += ((ay.kilit ? 1 : 0) - ay.w) * yk(ay.kilit ? 40 : 14);
          _h.copy(_an);
          if (ay.w > 0.002) { _h.x = lerp(_an.x, ay.son.x, ay.w); _h.z = lerp(_an.z, ay.son.z, ay.w); }
          _h.y = havada ? _an.y : Math.max(yAsil, zemin + hA);
        }
        if (_h.distanceToSquared(_an) < 1e-6) continue;
        ay.uc.getWorldQuaternion(_fq); // ayak tabanı animasyondaki yönünü korusun
        ikiKemikIK(ay.ust, ay.alt, ay.uc, _h);
        ay.uc.parent.getWorldQuaternion(_pq);
        ay.uc.quaternion.copy(_pq.invert().multiply(_fq));
        ay.uc.updateMatrixWorld(true);
      }
      // ayak ucu: parmak eklemi zeminin altına inmesin (bilekten yukarı döndürülür)
      if (!havada && parmakY !== null) {
        const hB = parmakY * olcek;
        for (const ay of bacaklar) {
          if (!ay.parmak) continue;
          dunyaKonum(ay.parmak, _an);
          const zemin = opts.zeminY ? Math.min(kokY + 0.3, Math.max(kokY - 0.3, opts.zeminY(_an.x, _an.z))) : kokY;
          if (_an.y < zemin + hB - 0.002) { _an.y = zemin + hB; yonelt(ay.uc, ay.parmak, _an); }
        }
      }

      // adım sesi: sol basış f = 0, sağ basış baskın klibin sagFaz'ında
      if (opts.adimCb && v > 0.3 && !havada) {
        const bask = loko.reduce((a, b) => (b.w > a.w ? b : a));
        const yarim = f < bask.sagFaz ? 0 : 1;
        if (sonAdim !== -1 && yarim !== sonAdim) opts.adimCb(!!opts.kosuyor);
        sonAdim = yarim;
      } else sonAdim = -1;
    },
  };
}

// Çizim karakter (oyuncu-karakter.js) + seçilen GLB. Çizim karakterin grubu dış grup olarak kalır (konum ve dönüşü
// kendi ölçümünde kullanıyor); GLB onun çocuğu olur, çizim gövdesi gizlenir.
export function secimliKarakterKur(cizim, { mobil = AYAR.mobil } = {}) {
  const grup = cizim.grup;
  const cizimGovde = [...grup.children];
  let istenen = karakterSecimi(), glb = null, yuklenen = null, basladi = false;
  let oncekiP = null, vOlc = 0;

  const yukle = (kod) => {
    if (glb && yuklenen === kod) return glb.hazir;
    if (glb) { grup.remove(glb.grup); glb.birak(); glb = null; yuklenen = null; }
    if (kod === 'cizim') return Promise.resolve(null);
    const yeni = glbKarakterOlustur({ ad: kod, mobil });
    glb = yeni; yuklenen = kod;
    yeni.grup.visible = false;
    grup.add(yeni.grup);
    yeni.hazir.catch((e) => {
      console.warn(`[karakter] ${kod} yüklenemedi, çizim karaktere dönülüyor:`, e?.message ?? e);
      if (glb === yeni) { grup.remove(yeni.grup); yeni.birak(); glb = null; yuklenen = null; }
    });
    return yeni.hazir;
  };

  const sec = (kod) => {
    if (!gecerli(kod)) return Promise.resolve(null);
    istenen = kod;
    basladi = true;
    return yukle(kod);
  };
  addEventListener(OLAY, (e) => sec(e.detail));

  // Açılıştan sonra boşta: indir, derle, dokuları yükle (yaya kipine ilk geçişte donmasın)
  let onYuklendi = false;
  function onYukle(ctx) {
    if (onYuklendi) return; onYuklendi = true;
    basladi = true;
    const hedef = yukle(istenen);
    hedef?.then?.(() => { if (glb?.model) return onDerle(glb.grup, ctx); }).catch(() => {});
  }

  function animasyon(dt, opts = {}) {
    if (!basladi) { basladi = true; yukle(istenen); }
    const glbAktif = !!(glb && glb.ozellikler.yuklendi && yuklenen === istenen && !opts.binici && !opts.oturuyor);
    for (const c of cizimGovde) c.visible = !glbAktif;
    if (glb) glb.grup.visible = glbAktif;
    // gerçekten alınan yol (duvara takılınca ayak yerinde saymasın; balon/kayakta hız 0 gelir)
    const p = grup.position, adim = Math.max(1e-4, dt || 0);
    let v = Math.max(0, opts.hiz ?? 0);
    if (oncekiP) {
      const d = Math.hypot(p.x - oncekiP.x, p.z - oncekiP.z) / adim;
      if (d < 14) v = v > 0.1 ? Math.min(v, d) : 0;
    } else oncekiP = new THREE.Vector3();
    oncekiP.copy(p);
    vOlc += (v - vOlc) * (1 - Math.exp(-12 * adim));
    if (glbAktif) { glb.animasyon(dt, { ...opts, hiz: vOlc }); return; }
    cizim.animasyon(dt, opts);
  }

  const api = {
    grup,
    animasyon,
    sec,
    onYukle,
    get secili() { return istenen; },
    get gorunen() { return glb && glb.ozellikler.yuklendi && yuklenen === istenen ? yuklenen : 'cizim'; },
    get hazir() { return glb ? glb.hazir : Promise.resolve(null); },
    get ozellikler() { return glb?.ozellikler.yuklendi && yuklenen === istenen ? glb.ozellikler : cizim.ozellikler; },
    cizim,
  };
  if (typeof window !== 'undefined') window.__oyuncuKarakter = api; // deneme betikleri
  return api;
}
