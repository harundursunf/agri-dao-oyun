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
//     Yeni hareketler (2026-12-22): yürüme (3 hız), koşu (3 hız) ve durma (3 kayıt) hareket.json/.bin'den gelir; hıza komşu
//     iki klip ortak fazla karışır, bükme ve kodla rahat duruş gerekmez. Yukarıdaki düzen yalnız dosya yoksa ya da
//     ?hareket=eski ile çalışır. Zıplama hâlâ GLB'deki koşu klibinden.
//     Kalkış, duruş ve dönüş (2026-12-22) gecis-hareket.js'te: animasyon'a girdi / hedef / fark / kalan verilirse çalışır
//     (kipler/yaya.js); ?hareket=gecissiz kapatır.
//   secimliKarakterKur(cizim) → aynı arayüz + sec(kod), onYukle(ctx): çizim karakterin (oyuncu-karakter.js) grubuna
//     GLB'yi ekler, seçime göre birini gösterir. onYukle açılıştan sonra boşta modeli indirir, gölgelendiricilerini
//     derler ve dokularını yükler; yaya kipine ilk geçişteki donma (~650 ms) bunu önler.
//   Seçim: ?karakter=cizim|makehuman|ana|anayaz|rocketbox2 > localStorage 'oyuncuKarakter' > 'ana'. Yüklenemezse çizim.
//   secimDurumu.kod: anlık seçim (sürücü her karede okur; menüden değişince güncellenir).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { dunyaKonum, dunyadaDondur, dunyadaOtele, yonelt, ikiKemikIK } from './iskelet-ik.js';
import { gecisKur } from './gecis-hareket.js'; // kalkış, duruş, dönüş
import { boksKur } from './boks-hareket.js'; // boks duruşu ve vuruşları (opts.boks verilince; boks-kose.js)

export const KARAKTER_SECENEKLERI = [
  { kod: 'cizim', ad: 'Çizim' },
  { kod: 'makehuman', ad: 'MakeHuman' },
  { kod: 'doruk', ad: 'Baran' },
  { kod: 'dorukyaz', ad: 'Baran (Yaz)' },
  { kod: 'rocketbox2', ad: 'Rocketbox 2' }, // deneme (2026-12-20): Microsoft Rocketbox Male_Adult_02, oyunun iskeletine bağlı (araclar/rocketbox-donustur.mjs)
  { kod: 'ana', ad: 'Ana Karakter' }, // varsayılan (2026-12-21): Tripo modeli, oyunun iskeletine bağlı (araclar/tripo-donustur.mjs)
  { kod: 'anayaz', ad: 'Ana Karakter (Yaz)' }, // aynı adam tişörtle; 'ana' seçiliyken yazın kendiliğinden giyilir (kiyafet)
];
const GLB = {
  makehuman: { dosya: 'makehuman-erkek', mobilAyri: false },
  doruk: { dosya: 'doruk-erkek', mobilAyri: false },
  dorukyaz: { dosya: 'dorukyaz-erkek', mobilAyri: false },
  rocketbox2: { dosya: 'rocketbox2-erkek', mobilAyri: false },
  ana: { dosya: 'ana-erkek', mobilAyri: true }, // telefonda ana-erkek-mobil.glb (23,8 bin üçgen; renk dokusu 1024, öbürleri 512)
  anayaz: { dosya: 'anayaz-erkek', mobilAyri: true },
  apo: { dosya: 'apo', mobilAyri: true }, // çay ocağındaki Apo (oturan-oyuncu.js karakter: 'apo'); oyuncu seçeneği değil. Tripo modeli (2026-12-21)
  berfin: { dosya: 'berfin', mobilAyri: true }, // B Yüzü hikâyesindeki Berfin (berfin-govde.js, berfin-koltuk.js); oyuncu seçeneği değil. Tripo modeli (2026-12-25)
};
const ANAHTAR = 'oyuncuKarakter', VARSAYILAN = 'ana', OLAY = 'oyuncukarakter', KIYAFET_OLAY = 'oyuncukiyafet';
const gecerli = (k) => KARAKTER_SECENEKLERI.some((s) => s.kod === k);

export function karakterSecimi() {
  try { const u = new URLSearchParams(location.search).get('karakter'); if (gecerli(u)) return u; } catch { /* yok */ }
  try { const k = localStorage.getItem(ANAHTAR); if (gecerli(k)) return k; } catch { /* yok */ }
  return VARSAYILAN;
}
// Kayıtlı tercih aynı kalır. Sürücü, oturan oyuncu ve yaya aynı kıyafeti kullanır.
let yazlik = new URLSearchParams(globalThis.location?.search).get('mevsim') === 'yaz';
let tercih = karakterSecimi();
const YAZLIK = { doruk: 'dorukyaz', ana: 'anayaz' };
const kiyafet = kod => yazlik && YAZLIK[kod] ? YAZLIK[kod] : kod;
export const secimDurumu = { get kod() { return kiyafet(tercih); } };
export function karakterMevsimi(mevsim) { // her karede çağrılabilir: yalnız değişince haber verir
  if (yazlik === (mevsim === 'yaz')) return;
  yazlik = !yazlik;
  globalThis.dispatchEvent?.(new CustomEvent(KIYAFET_OLAY));
}

// Ayarlar menüsü çağırır: kaydeder ve açık karakteri (yaya ve sürücü) hemen değiştirir.
export function karakterSecimiKaydet(kod) {
  if (!gecerli(kod)) return;
  try { localStorage.setItem(ANAHTAR, kod); } catch { /* gizli kip */ }
  tercih = kod;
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

// Yaya hareketleri (2026-12-22, Microsoft Rocketbox, MIT): hareket.json + hareket.bin (araclar/hareket-donustur.mjs). Bütün
// GLB karakterlerin dinlenme dönüşleri aynı olduğundan tek dosya hepsine uyar. Karakter GLB'sindeki klipler durur: sürücü,
// motor ve oturan oyuncu el tutuşunu onlardan alır. ?hareket=eski önceki yürüyüşü açar (karşılaştırma için).
let hareketP = null;
const HAREKET = new URLSearchParams(globalThis.location?.search).get('hareket'), ESKI_HAREKET = HAREKET === 'eski', GECISSIZ = HAREKET === 'gecissiz';
function hareketVeri() {
  if (ESKI_HAREKET) return Promise.resolve(null);
  hareketP ??= (async () => {
    const taban = new URL('./modeller/karakter/hareket', import.meta.url).href;
    const [j, b] = await Promise.all([fetch(`${taban}.json`), fetch(`${taban}.bin`)]);
    if (!j.ok || !b.ok) throw new Error(`hareket dosyası yok (${j.status}/${b.status})`);
    const bilgi = await j.json(), tampon = await b.arrayBuffer(), nK = bilgi.kemikler.length;
    const klipler = bilgi.klipler.map((k) => {
      const ham = new Int16Array(tampon, k.don, nK * k.kare * 4), don = new Float32Array(ham.length);
      for (let i = 0; i < ham.length; i += 4) {
        const u = 1 / (Math.hypot(ham[i], ham[i + 1], ham[i + 2], ham[i + 3]) || 1);
        for (let c = 0; c < 4; c++) don[i + c] = ham[i + c] * u;
      }
      const zaman = Float32Array.from({ length: k.kare }, (_, i) => (k.sure_s * i) / (k.kare - 1));
      return { ...k, zaman, don, kalca: new Float32Array(tampon, k.kalca, k.kare * 3), kok: k.kok === undefined ? null : new Float32Array(tampon, k.kok, k.kare * 3) };
    });
    return { kemikler: bilgi.kemikler, el: bilgi.el, klipler };
  })();
  hareketP.catch(() => { hareketP = null; });
  return hareketP;
}

// Ortak hareketleri bu modelin bacak boyuna uydurur: [{ ad, tur, klip: AnimationClip (geçişte yok), hiz (m/s, model ölçeğinde), ... }].
// Model dinlenme duruşundayken çağrılır. Taban: topuk ve ayak ucu karelerin çoğunda tam yere değecek kadar kalça kaydırılır.
function hareketKlipleri(veri, model, kemik) {
  const B = (ad) => kemik[ad];
  model.updateMatrixWorld(true);
  const ters = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const M = (o) => new THREE.Matrix4().multiplyMatrices(ters, o.matrixWorld);
  const yer = (o) => new THREE.Vector3().setFromMatrixPosition(M(o));
  const kokM = M(B('Root')), kokTers = kokM.clone().invert(), kokQ = new THREE.Quaternion().setFromRotationMatrix(kokM);
  const bacak = B('calf_l').position.length() + B('foot_l').position.length();
  const kalca0 = yer(B('pelvis')), bilek = yer(B('foot_l')).add(yer(B('foot_r'))).multiplyScalar(0.5);
  const sira = Object.fromEntries(veri.kemikler.map((ad, i) => [ad, i]));
  const taban = ['l', 'r'].map((y) => { // ayak kemiğinin ekseninde topuk ve ayak ucu altı
    const m = M(B(`foot_${y}`)).invert(), a = yer(B(`foot_${y}`)), u = yer(B(`ball_${y}`));
    return { y, nokta: [new THREE.Vector3(a.x, 0, a.z - 0.055).applyMatrix4(m), new THREE.Vector3(u.x, 0, u.z).applyMatrix4(m)] };
  });
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), qk = new THREE.Quaternion(), v = new THREE.Vector3();
  return veri.klipler.map((k) => {
    const loko = k.tur === 'loko', ox = loko ? kalca0.x : bilek.x, oz = loko ? kalca0.z : bilek.z;
    const don = (ad, i, hedef) => hedef.fromArray(k.don, (sira[ad] * k.kare + i) * 4);
    const gecis = k.tur === 'gecis', alt = [];
    for (let i = 0; i < k.kare - 1; i += k.kare > 60 ? 8 : 1) {
      let enAlt = Infinity;
      for (const { y, nokta } of taban) {
        p.set(0, k.kalca[i * 3 + 1] * bacak, 0); q.copy(kokQ).multiply(don('pelvis', i, qk));
        for (const ad of ['thigh', 'calf', 'foot']) { p.add(v.copy(B(`${ad}_${y}`).position).applyQuaternion(q)); q.multiply(don(`${ad}_${y}`, i, qk)); }
        for (const n of nokta) enAlt = Math.min(enAlt, p.y + v.copy(n).applyQuaternion(q).y);
      }
      alt.push(enAlt);
    }
    alt.sort((a, b) => a - b);
    const dy = -alt[Math.floor(alt.length * (k.kosu ? (gecis ? 0.3 : 0.15) : 0.5))]; // koşuda karelerin çoğunda iki ayak da havada
    const konum = new Float32Array(k.kare * 3);
    for (let i = 0; i < k.kare; i++) p.set(ox + k.kalca[i * 3] * bacak, k.kalca[i * 3 + 1] * bacak + dy, oz + k.kalca[i * 3 + 2] * bacak).applyMatrix4(kokTers).toArray(konum, i * 3);
    if (gecis) return { ...k, bacak, konum, yerde: [...k.basan].flatMap((b) => [b & 1, b >> 1]) };
    const izler = veri.kemikler.map((ad, b) => new THREE.QuaternionKeyframeTrack(`${ad}.quaternion`, k.zaman, k.don.subarray(b * k.kare * 4, (b + 1) * k.kare * 4)));
    izler.push(new THREE.VectorKeyframeTrack('pelvis.position', k.zaman, konum));
    return { ...k, bacak, konum, klip: new THREE.AnimationClip(k.ad, k.sure_s, izler), hiz: loko ? k.hiz_bacak * bacak : 0 };
  });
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
export function gevsekEl(kemik, klipler, oran = 0.35, basparmak = 0.35) {
  const kaynak = klipler.find((c) => c.name === 'bekle') ?? klipler[0];
  const sonuc = new Map();
  for (const [ad, b] of Object.entries(kemik)) {
    if (!PARMAK.test(ad)) continue;
    const iz = kaynak?.tracks.find((t) => t.name === `${ad}.quaternion`);
    const q = b.quaternion.clone();
    if (iz) q.slerp(new THREE.Quaternion().fromArray(iz.values, 0), /^thumb/.test(ad) ? oran * basparmak : oran);
    sonuc.set(b, q);
  }
  return sonuc;
}

export function glbKarakterOlustur({ ad, mobil = AYAR.mobil, boks = false } = {}) { // boks: animasyon(dt, { boks: boksor() }) ile duruş ve vuruşlar (boks-hareket.js)
  const grup = new THREE.Group();
  grup.name = `oyuncu_glb_${ad}`;
  const ozellikler = { oyuncu: true, glb: ad, boy: 1.8, ucgen: 0, cizim: 0, yuklendi: false };
  let model = null, mixer = null, motor = null, birakildi = false;

  const hazir = (async () => {
    const [k, hareket] = await Promise.all([glbKopya(ad, { mobil }), hareketVeri().catch((e) => { console.warn('[karakter] yeni hareketler yüklenemedi, eskisi kullanılıyor:', e?.message ?? e); return null; })]);
    if (birakildi) throw new Error('bırakıldı');
    model = k.model;
    Object.assign(ozellikler, { boy: k.bilgi.boy_m ?? 1.8, ucgen: k.ucgen, cizim: k.cizim, kaynak: k.bilgi.kaynak });
    mixer = new THREE.AnimationMixer(model);
    motor = hareketMotoru(model, mixer, k, hareket, boks);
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

  return { grup, animasyon, ozellikler, hazir, birak, get model() { return model; }, get gecis() { return motor?.gecis ?? null; }, get boks() { return motor?.boks ?? null; } };
}

// Hız → klip ağırlıkları ve ortak faz; ardından rahat duruş, gevşek eller, nefes/bakınma ve ayak kilidi.
// bilgi: { adim_hizi_m_sn{yuru,kos,hizli_kos}, basan_kare_oran{klip:[sol,sag]} }
// Gözler önce hedefe gider, baş gecikerek yetişir. Gövde ve ağız aynı nefes fazını kullanır.
function yayaMimikKur(model, cene) {
  const yuzler = [];
  model.traverse(o => {
    const d = o.morphTargetDictionary;
    if (d?.Kirp != null) yuzler.push({ d, w: o.morphTargetInfluences });
  });
  const { damp, smoothstep, clamp } = THREE.MathUtils;
  let kirp = 1.6, bekle = 0.9, hedef = 0, bas = 0, efor = 0, faz = 0;
  const poz = { nefes: 0, bak: 0, egil: 0 };
  return (dt, hiz, dur, don, hava) => {
    kirp -= dt;
    if (kirp < -0.24) kirp = 2.2 + Math.random() * 3.1;
    const kapak = smoothstep(-kirp, 0, 0.075) * (1 - smoothstep(-kirp, 0.1, 0.24));
    if (dur < 0.6 || Math.abs(don) > 0.5) {
      hedef = 0;
      bekle = 1;
    } else if ((bekle -= dt) <= 0) {
      hedef = hedef ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.5);
      bekle = hedef ? 0.8 + Math.random() : 2 + Math.random() * 3;
    }
    bas = damp(bas, hedef, 4, dt);
    const kos = smoothstep(hiz, 1.8, 5.6);
    efor = damp(efor, kos, kos > efor ? 1.2 : 0.42, dt);
    faz += dt * (1.46 + 2.1 * efor);
    const soluk = Math.sin(faz);
    poz.nefes = soluk * (1 + 1.35 * efor);
    poz.bak = bas * 0.26 * dur;
    poz.egil = efor * dur * (0.08 - soluk * 0.035);
    cene?.rotateX(efor * (0.034 - soluk * 0.018));
    const goz = clamp((hedef - bas * 0.58) * dur + don * 0.33, -0.95, 0.95);
    for (const { d, w } of yuzler) {
      w[d.Kirp] = kapak;
      w[d.Bakis] = damp(w[d.Bakis], goz, 22, dt);
      w[d.Mutlu] = damp(w[d.Mutlu], dur * (1 - efor) * (0.08 + 0.22 * Math.abs(bas)), 3, dt);
      w[d.Sinirli] = damp(w[d.Sinirli], kos * 0.27 * (1 - hava), 5, dt);
      w[d.Saskin] = hava * 0.32 * (1 - kapak);
      w[d.Yuvarla] = efor * (0.12 - 0.08 * soluk);
    }
    return poz;
  };
}

function hareketMotoru(model, mixer, { klipler, bilgi, kemik }, hareket = null, boksVar = false) {
  const mimik = /^(ana|anayaz)-erkek$/.test(bilgi.ad) ? yayaMimikKur(model, kemik.cene) : null;
  // bilgi.diz_ileri: dururken diz ileri bükülür, kalça az iner (Ana Karakter; durma klibinde sol diz yana kaçıyordu)
  const doruk = bilgi.ad === 'doruk-erkek' || bilgi.ad === 'dorukyaz-erkek' || bilgi.diz_ileri === true;
  const K = Object.fromEntries(klipler.map((c) => [c.name, c]));
  const eylem = (klip) => { const a = mixer.clipAction(klip); a.play(); a.setEffectiveWeight(0); return a; };
  const faz = (ad) => bilgi.basan_kare_oran?.[ad] ?? [0, 0.5];

  // --- Dinlenme duruşundan ölçümler ve rahat duruş hedefleri (eylemler bağlanmadan önce: model dinlenmede) ---
  const B = (ad) => kemik[ad];
  model.updateMatrixWorld(true);
  const modelTers = new THREE.Matrix4().copy(model.matrixWorld).invert();
  const yerel = (o) => dunyaKonum(o).applyMatrix4(modelTers); // model uzayında konum
  const solX = Math.sign(yerel(B('upperarm_l')).x) || 1;
  const boks = boksVar ? boksKur({ kemik, model, yumruk: gevsekEl(kemik, klipler, 1, 0.94) }) : null, boksKare = {}; // model dinlenmedeyken ölçer
  const bilekY = (yerel(B('foot_l')).y + yerel(B('foot_r')).y) / 2; // ayak bileğinin tabandan yüksekliği
  const parmakY = B('ball_l') ? (yerel(B('ball_l')).y + yerel(B('ball_r')).y) / 2 : null; // ayak ucu ekleminin yüksekliği
  const yeni = hareket ? hareketKlipleri(hareket, model, kemik) : null; // null: karakter GLB'sinin kendi klipleri (eski düzen)
  const elKos = new Map(); // koşarken elin kıvrımı (yalnız yeni hareketlerde)
  const el = yeni ? new Map() : gevsekEl(kemik, klipler, 0.32);
  if (yeni) for (const ad of Object.keys(hareket.el.dur)) if (B(ad)) { el.set(B(ad), new THREE.Quaternion().fromArray(hareket.el.dur[ad]).normalize()); elKos.set(B(ad), new THREE.Quaternion().fromArray(hareket.el.kos[ad]).normalize()); }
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

  const yb = bilgi.yuruyus ?? null, olcekM = bilgi.olcek ?? 1;
  const loko = yeni ? yeni.filter((k) => k.tur === 'loko').map((k) => {
    const a = eylem(k.klip), v = k.hiz * olcekM;
    a.timeScale = 0; // zaman elle sürülür
    return { ad: k.ad, v, T: k.sure_s, L: v * k.sure_s, sol: k.faz_kay, kosu: k.kosu, basis: k.basis, a, w: 0, hedef: 0, bukum: null };
  }).sort((x, y) => x.v - y.v) : LOKO.filter((ad) => K[ad] && bilgi.adim_hizi_m_sn?.[ad] > 0).map((ad) => {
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
  // Durma: kayıtların hepsi aynı duruşla başlayıp biter, uç uca eklenir; durunca ilki başlar, sonra karışık sırayla
  const bekleme = (yeni ?? []).filter((k) => k.tur === 'bekle').map((k) => { const a = eylem(k.klip); a.timeScale = 0; return { a, T: k.sure_s }; });
  let bekI = 0, bekT = 0;
  const gecis = yeni && !GECISSIZ ? gecisKur({ klipler: yeni, adlar: hareket.kemikler, kemik, olcek: olcekM }) : null;

  // Zıplama: varsa 'zipla' klibi, yoksa koşu klibinin uçuş anı (sol basıştan ~0,3 döngü sonra) dondurulur
  let zipla = null, ziplaZaman = 0;
  if (K.zipla) { zipla = eylem(K.zipla); zipla.timeScale = 0; }
  else {
    const kaynakAd = K.kos ? 'kos' : LOKO.findLast((ad) => K[ad]);
    if (kaynakAd) {
      const kl = K[kaynakAd].clone(); kl.name = '__zipla';
      zipla = eylem(kl); zipla.timeScale = 0;
      ziplaZaman = ((faz(kaynakAd)[0] + 0.3) % 1) * kl.duration;
    }
  }

  // three PropertyMixer değer değişmediyse kemiğe yazmaz: üstüne eklenen düzeltmeler (rahat duruş, IK) birikmesin diye
  // her karede kemikler önce karıştırıcının son temiz çıktısına döndürülür, güncellemeden sonra yeni çıktı saklanır.
  const tumKemik = Object.values(kemik);
  const temiz = tumKemik.map((b) => ({ q: b.quaternion.clone(), p: b.position.clone(), s: b.scale.clone() }));

  // Ayak kilidi durumu
  const bacaklar = ['l', 'r'].map((y) => ({ ust: B(`thigh_${y}`), alt: B(`calf_${y}`), uc: B(`foot_${y}`), parmak: B(`ball_${y}`), kilit: null, son: new THREE.Vector3(),  w: 0, yon: 0, adimT: 0, adimBas: new THREE.Vector3() }))
    .filter((b) => b.ust && b.alt && b.uc);
  const _an = new THREE.Vector3(), _h = new THREE.Vector3(), _mq = new THREE.Quaternion(), _q = new THREE.Quaternion();
  const _fq = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  const _ex = new THREE.Vector3(), _ez = new THREE.Vector3(), _ey = new THREE.Vector3(0, 1, 0), _ofs = new THREE.Vector3();
  const _ms = new THREE.Vector3(), _pk = new THREE.Vector3();

  // --- yeni hareketlerde ayaklar (2026-12-22) ---
  // Her ayağın klipteki yerine eklenen yatay bir kayması (o) var. Yere basan nokta (ayak ucu; o havadaysa topuk) dünyada ne
  // kadar kaydıysa o tersine eklenir: nokta yerinde kalır, topuk kalkarken bilek doğal ilerler. Ayak havadayken o söner. Değer hiç
  // atlamadığı için diz de sıçramaz. Eğimde ayak kendi altındaki zemine iner ya da çıkar, kalça alçaktaki ayağa göre iner, taban
  // eğime yatar. Dururken ayaklar yerinden uzaksa (dönüş, duruş) sırayla adım atar.
  const izler = yeni ? bacaklar.map((b) => ({ ...b, o: new THREE.Vector2(), ov: new THREE.Vector2(), A: new THREE.Vector3(), C: new THREE.Vector3(), A0: null, C0: new THREE.Vector3(), simdi: new THREE.Vector3(), uzanma: 0, dz: 0, zem: 0, wT: 0, adimT: 0, yon: null })) : [];
  const _ka = new THREE.Vector3(), _kd = new THREE.Vector3();
  let kalcaDy = 0;
  function yeniAyaklar(adim, opts, v, havada, yon, kokY, olcek, durus) {
    const yk = (k) => 1 - Math.exp(-k * adim), hA = bilekY * olcek, hB = (parmakY ?? 0) * olcek;
    const zeminAl = (x, z) => { const y = opts.zeminY && !havada ? opts.zeminY(x, z) : kokY; return Number.isFinite(y) ? sinir(y, kokY - 0.2, kokY + 0.3) : kokY; }; // yüksek kenarda çömelmesin
    let alcak = 0;
    for (const ay of izler) {
      dunyaKonum(ay.uc, ay.A); dunyaKonum(ay.parmak ?? ay.uc, ay.C); ay.uzanma = ay.A.distanceTo(dunyaKonum(ay.ust, _ka));
      ay.zem = zeminAl(ay.A.x + ay.o.x, ay.A.z + ay.o.y);
      ay.dz += (ay.zem - kokY - ay.dz) * yk(18);
      alcak = Math.min(alcak, ay.dz);
    }
    kalcaDy += ((havada ? 0 : 0.8 * alcak) - kalcaDy) * yk(14);
    if (kalcaDy < -0.001) dunyadaOtele(B('pelvis'), _ofs.set(0, kalcaDy, 0));
    for (const [no, ay] of izler.entries()) {
      const { A, C, o } = ay;
      let basiyor = false;
      if (ay.A0 && A.distanceToSquared(ay.A0) < 0.6) {
        const uc = C.y - kokY < hB + 0.02, S = uc ? C : A, S0 = uc ? ay.C0 : ay.A0, dx = S.x - S0.x, dz = S.z - S0.z;
        basiyor = !havada && ay.adimT === 0 && (gecis?.aktif ? gecis.yerde(no) && (C.y - kokY < hB + 0.03 || A.y - kokY < hA + 0.03) && Math.hypot(dx, dz) < 0.1 : (uc || A.y - kokY < hA + 0.02) && Math.hypot(dx, dz) / adim < 0.25 + 0.45 * v);
        ay.yerde = basiyor || (!havada && ay.adimT === 0 && A.y - kokY < hA + 0.045);
        if (basiyor) { o.x -= dx; o.y -= dz; ay.ov.set(-dx / adim, -dz / adim); }
      } else { o.set(0, 0); ay.ov.set(0, 0); ay.A0 ??= new THREE.Vector3(); ay.yon = yon; } // ilk kare ya da ışınlanma
      ay.A0.copy(A); ay.C0.copy(C);
      if (!basiyor) { // yaylı söner: ayak bırakılırken hızı da korunur, diz sıçramaz
        const w = havada ? 24 : 15, e = Math.exp(-w * adim), bx = ay.ov.x + w * o.x, bz = ay.ov.y + w * o.y;
        ay.ov.set((ay.ov.x - w * bx * adim) * e, (ay.ov.y - w * bz * adim) * e); o.set((o.x + bx * adim) * e, (o.y + bz * adim) * e);
        if (ay.adimT === 0) ay.yon = yon;
      }
      const enCok = durus ? 0.3 : 0.2, u = o.length(); if (u > enCok) o.multiplyScalar(enCok / u);
      const don = Math.abs(Math.atan2(Math.sin(yon - ay.yon), Math.cos(yon - ay.yon)));
      if (durus && basiyor && (don > 0.35 || u > 0.1) && izler.every((b) => b.adimT === 0)) { ay.adimBas.copy(ay.simdi); ay.adimT = 1e-4; }
      let y = Math.max(A.y, kokY + hA) + ay.dz; // dz yumuşatılmış: kaldırım kenarında ayak bir karede zıplamaz
      if (ay.adimT > 0) { // adım: eski basış yerinden klipteki yere, yay çizerek
        ay.adimT += adim;
        const t = Math.min(1, ay.adimT / ADIM_SURE), e = t * t * (3 - 2 * t);
        y += 0.06 * olcek * Math.sin(Math.PI * t);
        o.set((ay.adimBas.x - A.x) * (1 - e), (ay.adimBas.z - A.z) * (1 - e));
        if (t >= 1 || havada) { ay.adimT = 0; ay.yon = yon; } ay.ov.set(0, 0);
      }
      _h.set(A.x + o.x, havada ? A.y : y, A.z + o.y);
      // bacağın rahat uzanamadığı yer: yatayda klipteki yerine çekilir (yoksa diz bir karede dümdüz olup geri atıyor)
      dunyaKonum(ay.ust, _ka);
      const boy = _ka.distanceTo(dunyaKonum(ay.alt, _pk)) + _pk.distanceTo(dunyaKonum(ay.uc, _an)), sn = Math.max(ay.uzanma, 0.99 * boy);
      if (_h.distanceTo(_ka) > sn) {
        let a = 0, b = 1;
        for (let i = 0; i < 7; i++) { const m = (a + b) / 2; _h.x = A.x + o.x * m; _h.z = A.z + o.y * m; if (_h.distanceTo(_ka) > sn) b = m; else a = m; }
        o.multiplyScalar(a); _h.x = A.x + o.x; _h.z = A.z + o.y;
      }
      { // yumuşak uzanma: bacak klipteki boyundan uzuna gerilirken dümdüz olmadan yavaşlar (yokuş aşağı basışta diz kilitlenmesin)
        const d = _h.distanceTo(_ka), pay = Math.max(0.002, 0.998 * boy - ay.uzanma), fazla = d - ay.uzanma;
        if (fazla > 0) _h.sub(_ka).multiplyScalar((ay.uzanma + pay * (1 - Math.exp(-fazla / pay))) / d).add(_ka);
      }
      ay.simdi.copy(_h);
      ay.wT += ((basiyor ? 1 : 0) - ay.wT) * yk(14);
      ay.uc.getWorldQuaternion(_fq); // taban klipteki yönünü korur, basarken zeminin eğimine yatar
      if (Math.abs(egimSm) > 0.01) _fq.premultiply(_q.setFromAxisAngle(_ex, -Math.atan(sinir(egimSm, -0.5, 0.5)) * ay.wT));
      if (_h.distanceToSquared(_an) > 1e-8) { // diz klipteki büküm yönünü korur (bacakla birlikte döner; hafif öne çekilir): ayak çok kayınca ters dönmesin
        const e = _s.subVectors(_an, _ka).normalize(), diz = _pk.sub(_ka); // _pk: diz, _an: bilek, _ka: kalça eklemi
        diz.addScaledVector(e, -diz.dot(e)).addScaledVector(_ez, 0.015).applyQuaternion(_q.setFromUnitVectors(e, _kd.subVectors(_h, _ka).normalize()));
        ikiKemikIK(ay.ust, ay.alt, ay.uc, _h, diz);
      }
      ay.uc.parent.getWorldQuaternion(_pq);
      ay.uc.quaternion.copy(_pq.invert().multiply(_fq));
      ay.uc.updateMatrixWorld(true);
    }
  }

  let f = 0, wLoko = 0, wHava = 0, havaT = 0, sonAdim = -1, zt = Math.random() * 100;
  let gx = null, gz = 0, gYon = 0; // kökün önceki yeri ve yönü (geçişler)
  let sonYon = null, sonV = null, wDon = 0, aOn = 0, egimSm = 0; // dönüş hızı (rad/sn), ileri ivme, zemin eğimi (yumuşatılmış)
  return {
    gecis, boks, // deneme betikleri; boks: eldiven ve nişan (boks-kose.js)
    uygula(dt, opts = {}) {
      if (!(dt > 0)) dt = 0.0001;
      const adim = Math.min(0.1, dt);
      zt += adim;
      const v = Math.max(0, opts.hiz ?? 0), havada = !!opts.havada;
      const yk = (k) => 1 - Math.exp(-k * adim);

      // kalkış, duruş, dönüş: hangi kaydın süreceğine karar verilir (olay: bu karede kaynak değişti)
      let olay = null;
      if (gecis) {
        model.updateWorldMatrix(true, false);
        const e = model.matrixWorld.elements, x = e[12], z = e[14], yn = Math.atan2(e[8], e[10]);
        if (gx !== null && Math.hypot(x - gx, z - gz) > 1) { gecis.sifirla(); gx = null; } // ışınlanma
        const d = { adim, v, girdi: opts.girdi, hedef: opts.hedef ?? v, fark: opts.fark ?? 0, kalan: opts.kalan, havada, wLoko, basan: izler.map((a) => a.yerde === true), yon: yn, dx: gx === null ? 0 : x - gx, dz: gx === null ? 0 : z - gz, dYon: gx === null ? 0 : Math.atan2(Math.sin(yn - gYon), Math.cos(yn - gYon)) };
        gx = x; gz = z; gYon = yn;
        olay = gecis.karar(d);
        if (olay?.tip === 'loko') { f = olay.f; wLoko = 1; }
        else if (olay?.tip === 'bekle') { wLoko = 0; bekI = 0; bekT = 0; }
        else if (olay?.tip === 'gecis') gecis.kayitPoz(gecis.y1);
        if (gecis.aktif) gecis.ilerlet(d);
      }
      const f0 = f, bekT0 = bekT;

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
        if (yeni && wLoko < 0.03 && !gecis?.aktif) f = 0.2; // kalkış: ayaklar yan yanayken başlar, önce sağ ayak öne gider
        if (v > 0.02) f = (f + adim * v / L) % 1;
        for (let i = 0; i < loko.length; i++) loko[i].hedef = i === i0 && i === i1 ? 1 : i === i0 ? 1 - t : i === i1 ? t : 0;
        if (yeni) for (const l of loko) if (l.kosu) r += l.hedef;
      }

      // hedef ağırlıklar ve yumuşatma (kalan ağırlık dinlenme duruşuna gider: three AnimationMixer özgün değeri karıştırır)
      wLoko += (sat((v - 0.05) / 0.55) - wLoko) * yk(v > 0.1 ? 9 : 6);
      wHava += ((havada ? 1 : 0) - wHava) * yk(havada ? 14 : 16);
      havaT = havada ? havaT + adim : 0;
      for (const l of loko) l.w += (l.hedef - l.w) * (olay?.tip === 'loko' ? 1 : yk(10));
      const lokoTop = loko.reduce((s, l) => s + l.w, 0) || 1;
      const yer = 1 - wHava;
      const lokoZaman = (faz) => { for (const l of loko) l.a.time = (yeniDuzen && l.bukum ? bukulmus(l.bukum, faz, D) : (faz + l.sol) % 1) * l.T; };
      lokoZaman(f);
      for (const l of loko) l.a.setEffectiveWeight(yer * wLoko * (l.w / lokoTop));
      if (zipla) {
        zipla.time = K.zipla ? Math.min(K.zipla.duration * 0.999, havaT) : ziplaZaman;
        zipla.setEffectiveWeight(wHava);
      }
      if (bekleme.length) {
        if (wLoko > 0.97) { bekI = 0; bekT = 0; } else bekT += adim; // yürürken başa sarılır (görünmez)
        if (bekT >= bekleme[bekI].T) { bekT -= bekleme[bekI].T; bekI = (bekI + 1 + Math.floor(Math.random() * (bekleme.length - 1))) % bekleme.length; } // aynı kayıt üst üste gelmez
        bekleme.forEach((b, i) => { b.a.time = i === bekI ? bekT : 0; b.a.setEffectiveWeight(i === bekI ? yer * (1 - wLoko) : 0); });
      }
      const temizle = () => { for (let i = 0; i < tumKemik.length; i++) { const b = tumKemik[i], s = temiz[i]; b.quaternion.copy(s.q); b.position.copy(s.p); b.scale.copy(s.s); } };
      const karistir = () => { temizle(); mixer.update(adim); for (let i = 0; i < tumKemik.length; i++) { const b = tumKemik[i], s = temiz[i]; s.q.copy(b.quaternion); s.p.copy(b.position); s.s.copy(b.scale); } };
      if (gecis?.aktif) { temizle(); gecis.kayitPoz(gecis.y0); } // geçiş kaydı bütün gövdeyi sürer
      else {
        if (olay) { // kaynak değişti: yeni kaynağın bir önceki karedeki duruşu da gerekir
          lokoZaman(f0); if (bekleme.length) bekleme[bekI].a.time = bekT0;
          karistir(); gecis.kemikPoz(gecis.y1);
          lokoZaman(f); if (bekleme.length) bekleme[bekI].a.time = bekT;
        }
        karistir();
        if (gecis) gecis.kemikPoz(gecis.y0);
      }
      if (gecis) { if (olay) gecis.sapmaKur(adim); gecis.uygula(adim, v); }

      // --- rahat duruş + gevşek eller (yerel dönüşler) ---
      const wDur = yer * (1 - wLoko);
      if (yeni) for (const [b, q] of el) b.quaternion.copy(q).slerp(elKos.get(b), 0.3 + 0.7 * r * wLoko); // durma kaydında parmaklar dümdüz: hep biraz kıvrık
      else {
        for (const [b, q] of kolHedef) b.quaternion.slerp(q, wDur);
        for (const [b, q] of el) b.quaternion.slerp(q, 0.8);
      }

      // --- bundan sonrası dünya uzayında, model eksenleriyle ---
      model.parent?.updateWorldMatrix(true, false);
      model.updateMatrixWorld(true);
      model.matrixWorld.decompose(_p, _mq, _ms);
      _ex.set(1, 0, 0).applyQuaternion(_mq); _ez.set(0, 0, 1).applyQuaternion(_mq);
      const olcek = _ms.y || 1;
      if (gecis && gecis.O.lengthSq() > 1e-8) dunyadaOtele(B('pelvis'), _ofs.set(gecis.O.x, 0, gecis.O.y)); // kayıtla oyunun yolu arasındaki küçük fark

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
      const poz = mimik?.(adim, v, wDur, wDon, wHava);
      const nefes = poz?.nefes ?? Math.sin(zt * (Math.PI * 2 / 4.3));
      const agirlik = Math.sin(zt * (Math.PI * 2 / 8.5)) * 0.8 + Math.sin(zt * 0.9) * 0.2;
      if (!yeni && B('pelvis') && wDur > 0.01) { // yeni durma kayıtlarında ağırlık aktarma var
        dunyadaOtele(B('pelvis'), _ofs.copy(_ex).multiplyScalar(0.014 * agirlik * wDur).addScaledVector(_ey, (doruk ? -0.004 : -0.012) * wDur));
        dunyadaDondur(B('pelvis'), _q.setFromAxisAngle(_ez, 0.022 * agirlik * wDur));
        if (B('spine_02')) dunyadaDondur(B('spine_02'), _q.setFromAxisAngle(_ez, -0.03 * agirlik * wDur));
      }
      if (B('spine_03')) dunyadaDondur(B('spine_03'), _q.setFromAxisAngle(_ex, -0.012 * nefes * (0.4 + 0.6 * wDur)));
      if (B('neck_01') && B('head') && wDur > 0.01) {
        const bakK = yeni ? 0.6 : 1;
        const bak = (poz?.bak ?? 0) + gurultu(zt * 0.55, 1.3) * 0.2 * bakK * wDur;
        const egil = (poz?.egil ?? 0) + gurultu(zt * 0.4, 5.1) * 0.05 * bakK * wDur;
        if (poz && B('spine_03')) {
          dunyadaDondur(B('spine_03'), _q.setFromAxisAngle(_ey, poz.bak * 0.24));
          dunyadaDondur(B('spine_03'), _q.setFromAxisAngle(_ex, poz.egil * 0.65));
        }
        dunyadaDondur(B('neck_01'), _q.setFromAxisAngle(_ey, bak * 0.55));
        dunyadaDondur(B('head'), _q.setFromAxisAngle(_ey, bak * 0.45));
        dunyadaDondur(B('head'), _q.setFromAxisAngle(_ex, egil));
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
      const durus = !havada && wLoko < 0.35 && !gecis?.aktif;
      if (yeni) yeniAyaklar(adim, opts, v, havada, yon, kokY, olcek, durus);
      else for (const ay of bacaklar) {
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
        // Düz bacağa yakın duruşta küçük kalça kaymaları dizi yana çevirmesin.
        ikiKemikIK(ay.ust, ay.alt, ay.uc, _h, doruk && durus ? _ez : null);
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

      if (boks && (opts.boks || opts.yumruk || boks.aktif)) { // boks yokken iskelete dokunulmaz (yumruk: salonda eldivenin içinde parmaklar kapalı)
        Object.assign(boksKare, { ex: _ex, ey: _ey, ez: _ez, kok: _p, mq: _mq, olcek, hiz: v, yumruk: !!opts.yumruk });
        boks(adim, opts.boks ?? null, boksKare);
      }
      if (gecis?.aktif) { if (gecis.basti && opts.adimCb) opts.adimCb(!!opts.kosuyor); sonAdim = -1; return; }
      // adım sesi: sol basış f = 0, sağ basış baskın klibin sagFaz'ında
      if (opts.adimCb && v > 0.3 && !havada) {
        const bask = loko.reduce((a, b) => (b.w > a.w ? b : a));
        const yarim = bask.basis ? ((f - bask.basis[0] + 1) % 1 < (bask.basis[1] - bask.basis[0] + 1) % 1 ? 0 : 1) : f < bask.sagFaz ? 0 : 1;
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
  // glb: ekrandaki hazır model · siradaki: inmekte olan { kod, k }. Kıyafet değişince eldeki model yenisi hazır olana dek kalır;
  // ilk model inerken kimse görünmez. Çizim karakter yalnız seçilmişse ya da hiçbir model yüklenemezse çıkar.
  let istenen = karakterSecimi(), glb = null, yuklenen = null, siradaki = null, olmadi = false, basladi = false, derleCtx = null;
  let oncekiP = null, vOlc = 0, sonKiyafet = null, glbAcik = true; // glbAcik: son karede model mi istendi (binici ve otururken hayır)
  for (const c of cizimGovde) c.visible = istenen === 'cizim'; // arabadan ilk inişte, animasyon başlamadan önceki tek karede de görünmesin

  const at = (k) => { grup.remove(k.grup); k.birak(); };
  const siradakiBirak = () => { if (siradaki) { at(siradaki.k); siradaki = null; } };
  const yukle = (kod) => {
    sonKiyafet = kiyafet(kod);
    kod = sonKiyafet;
    if (glb && yuklenen === kod) { siradakiBirak(); return glb.hazir; }
    if (siradaki?.kod === kod) return siradaki.k.hazir;
    siradakiBirak();
    if (kod === 'cizim') { if (glb) at(glb); glb = null; yuklenen = null; return Promise.resolve(null); }
    const yeni = glbKarakterOlustur({ ad: kod, mobil, boks: true });
    siradaki = { kod, k: yeni };
    yeni.grup.visible = false;
    grup.add(yeni.grup);
    yeni.hazir.then(async () => {
      if (glb && derleCtx) await onDerle(yeni.grup, derleCtx).catch(() => {}); // eldeki görünürken arka planda derlenir
      if (siradaki?.k !== yeni) return;
      if (glb) at(glb);
      glb = yeni; yuklenen = kod; siradaki = null; olmadi = false;
      yeni.animasyon(0, { hiz: 0 }); yeni.grup.visible = glbAcik; // arabadayken değiştiyse iniş karesinde duruşuyla hazır
      if (glbAcik) for (const c of cizimGovde) c.visible = false;
    }).catch((e) => {
      if (siradaki?.k !== yeni) return;
      console.warn(`[karakter] ${kod} yüklenemedi, ${glb ? 'eldeki model kalıyor' : 'çizim karaktere dönülüyor'}:`, e?.message ?? e);
      siradakiBirak(); olmadi = true;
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
  addEventListener(KIYAFET_OLAY, () => { if (basladi) yukle(istenen); }); // mevsim değişince hemen: arabadan inmeyi beklemesin

  // Açılıştan sonra boşta: indir, derle, dokuları yükle (yaya kipine ilk geçişte donmasın)
  let onYuklendi = false;
  function onYukle(ctx) {
    if (onYuklendi) return; onYuklendi = true;
    basladi = true; derleCtx = ctx;
    const hedef = yukle(istenen);
    hedef?.then?.(() => { const k = siradaki?.k ?? glb; if (k?.model) return onDerle(k.grup, ctx); }).catch(() => {});
  }

  function animasyon(dt, opts = {}) {
    if (!basladi || sonKiyafet !== kiyafet(istenen)) { basladi = true; yukle(istenen); }
    glbAcik = !opts.binici && !opts.oturuyor;
    const glbAktif = !!glb && glbAcik;
    const cizimAcik = !glbAktif && (istenen === 'cizim' || olmadi || !!opts.binici || !!opts.oturuyor); // binici: çağıran (binek.js) grubu kendisi gizler
    for (const c of cizimGovde) c.visible = cizimAcik;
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
    get gorunen() { return glb ? istenen : 'cizim'; },
    get hazir() { return siradaki?.k.hazir ?? glb?.hazir ?? Promise.resolve(null); },
    get ozellikler() { return glb ? glb.ozellikler : cizim.ozellikler; },
    cizim,
    get gecis() { return glb?.gecis ?? null; },
    get model() { return glb?.model ?? null; }, get boks() { return glb?.boks ?? null; }, // boks köşesi
  };
  if (typeof window !== 'undefined') window.__oyuncuKarakter = api; // deneme betikleri
  return api;
}
