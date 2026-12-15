// GLB oyuncu karakterleri ve karakter seçimi.
//   glbKarakterOlustur({ ad, mobil }) → { grup, animasyon(dt, { hiz, kosuyor, havada, adimCb }), ozellikler, hazir, birak }
//     ad: 'makehuman' (ornek/modeller/karakter/<dosya>.glb + <dosya>.json; mobilAyri ise telefonda <dosya>-mobil.glb)
//     grup hemen döner; model yüklenince içine eklenir. hazir: Promise (yüklenemezse reddedilir).
//     Canlandırma: bekle / yuru / kos / hizli_kos klipleri hıza göre karışır (1B karışım alanı). Yürüme klipleri ortak
//     bir fazla sürülür: her klip sol ayağın bastığı anda hizalı (json basan_kare_oran), döngü başına alınan yol klipler
//     arasında karıştırılır, faz hızı = hız / döngü yolu; böylece basan ayak kaymaz. Zıplama klibi yoksa havada koşu
//     klibinin uçuş anı dondurulur.
//   secimliKarakterKur(cizim) → aynı arayüz + sec(kod): çizim karakterin (oyuncu-karakter.js) grubuna GLB'yi ekler,
//     seçime göre birini gösterir. Binici / oturan duruşları GLB'de yok, onlarda çizim karakter görünür.
//   Seçim: ?karakter=cizim|makehuman > localStorage 'oyuncuKarakter' > 'makehuman'. Yüklenemezse çizim.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';

export const KARAKTER_SECENEKLERI = [
  { kod: 'cizim', ad: 'Çizim' },
  { kod: 'makehuman', ad: 'MakeHuman' },
];
const GLB = {
  makehuman: { dosya: 'makehuman-erkek', mobilAyri: false },
};
const ANAHTAR = 'oyuncuKarakter', VARSAYILAN = 'makehuman', OLAY = 'oyuncukarakter';
const gecerli = (k) => KARAKTER_SECENEKLERI.some((s) => s.kod === k);

export function karakterSecimi() {
  try { const u = new URLSearchParams(location.search).get('karakter'); if (gecerli(u)) return u; } catch { /* yok */ }
  try { const k = localStorage.getItem(ANAHTAR); if (gecerli(k)) return k; } catch { /* yok */ }
  return VARSAYILAN;
}

// Ayarlar menüsü çağırır: kaydeder ve açık karakteri hemen değiştirir.
export function karakterSecimiKaydet(kod) {
  if (!gecerli(kod)) return;
  try { localStorage.setItem(ANAHTAR, kod); } catch { /* gizli kip */ }
  dispatchEvent(new CustomEvent(OLAY, { detail: kod }));
}

let yukleyiciP = null;
const yukleyici = () => (yukleyiciP ??= Promise.all([
  import('./lib/jsm/loaders/GLTFLoader.js'),
  import('./lib/jsm/libs/meshopt_decoder.module.js'),
]).then(([{ GLTFLoader }, { MeshoptDecoder }]) => {
  const l = new GLTFLoader();
  l.setMeshoptDecoder(MeshoptDecoder);
  return l;
}));

const sat = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const LOKO = ['yuru', 'kos', 'hizli_kos'];

export function glbKarakterOlustur({ ad, mobil = AYAR.mobil } = {}) {
  const tanim = GLB[ad];
  const grup = new THREE.Group();
  grup.name = `oyuncu_glb_${ad}`;
  const ozellikler = { oyuncu: true, glb: ad, boy: 1.8, ucgen: 0, cizim: 0, yuklendi: false };
  let model = null, mixer = null, motor = null, birakildi = false;

  const hazir = (async () => {
    if (!tanim) throw new Error(`bilinmeyen karakter: ${ad}`);
    const taban = new URL(`./modeller/karakter/${tanim.dosya}`, import.meta.url).href;
    const yanit = await fetch(`${taban}.json`);
    if (!yanit.ok) throw new Error(`${tanim.dosya}.json yok (${yanit.status})`);
    const bilgi = await yanit.json();
    const gltf = await (await yukleyici()).loadAsync(`${taban}${mobil && tanim.mobilAyri ? '-mobil' : ''}.glb`);
    if (birakildi) { kaynaklariBirak(gltf.scene); throw new Error('bırakıldı'); }
    model = gltf.scene;
    model.scale.setScalar(bilgi.olcek ?? 1);
    model.rotation.y = bilgi.yon_duzeltme_rad ?? 0;
    model.position.y = bilgi.taban_duzeltme_m ?? 0;

    // Gölge, kırpma ve ortam ışığı (oyunun ortam şiddeti kısık; çizim karakter gibi malzemede telafi edilir)
    const malzemeler = new Set();
    let ilkMesh = null;
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = true;
      o.receiveShadow = !mobil;
      o.frustumCulled = false; // iskeletli ağın sınır küresi dinlenme duruşundan; tek karakter, elemeye gerek yok
      ozellikler.ucgen += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3;
      ozellikler.cizim += Array.isArray(o.material) ? o.material.length : 1;
      for (const m of [].concat(o.material)) malzemeler.add(m);
      ilkMesh ??= o;
    });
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
    ozellikler.boy = bilgi.boy_m ?? 1.8;
    ozellikler.ucgen = Math.round(ozellikler.ucgen);
    ozellikler.kaynak = bilgi.kaynak;

    mixer = new THREE.AnimationMixer(model);
    motor = hareketMotoru(mixer, gltf.animations, bilgi);
    grup.add(model);
    motor.uygula(0.016, { hiz: 0 });
    ozellikler.yuklendi = true;
    return ozellikler;
  })();
  hazir.catch(() => {});

  function animasyon(dt, opts = {}) {
    if (!motor) return;
    motor.uygula(dt, opts);
  }

  function birak() {
    birakildi = true;
    if (mixer && model) { mixer.stopAllAction(); mixer.uncacheRoot(model); }
    if (model) { grup.remove(model); kaynaklariBirak(model); }
    model = mixer = motor = null;
  }

  return { grup, animasyon, ozellikler, hazir, birak };
}

function kaynaklariBirak(kok) {
  kok.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry?.dispose();
    for (const m of [].concat(o.material)) {
      for (const k of Object.keys(m)) if (m[k]?.isTexture) m[k].dispose();
      m.dispose();
    }
  });
}

// Hız → klip ağırlıkları ve ortak faz. bilgi: { adim_hizi_m_sn{yuru,kos,hizli_kos}, basan_kare_oran{klip:[sol,sag]} }
function hareketMotoru(mixer, klipler, bilgi) {
  const K = Object.fromEntries(klipler.map((c) => [c.name, c]));
  const eylem = (klip) => { const a = mixer.clipAction(klip); a.play(); a.setEffectiveWeight(0); return a; };
  const faz = (ad) => bilgi.basan_kare_oran?.[ad] ?? [0, 0.5];

  const bekle = K.bekle ? eylem(K.bekle) : null;
  const loko = LOKO.filter((ad) => K[ad] && bilgi.adim_hizi_m_sn?.[ad] > 0).map((ad) => {
    const v = bilgi.adim_hizi_m_sn[ad], T = K[ad].duration, a = eylem(K[ad]);
    a.timeScale = 0; // zaman elle sürülür
    const [sol, sag] = faz(ad);
    return { ad, v, T, L: v * T, sol, sagFaz: (((sag - sol) % 1) + 1) % 1, a, w: 0 };
  }).sort((x, y) => x.v - y.v);
  if (!loko.length) throw new Error('yürüme klibi yok');

  // Zıplama: varsa 'zipla' klibi, yoksa koşu klibinin uçuş anı (sol basıştan ~0,3 döngü sonra) dondurulur
  let zipla = null, ziplaZaman = 0;
  if (K.zipla) { zipla = eylem(K.zipla); zipla.timeScale = 0; }
  else {
    const kaynak = loko.find((l) => l.ad === 'kos') ?? loko[loko.length - 1];
    const kl = K[kaynak.ad].clone(); kl.name = '__zipla';
    zipla = eylem(kl); zipla.timeScale = 0;
    ziplaZaman = ((kaynak.sol + 0.3) % 1) * kaynak.T;
  }

  let f = 0, wBekle = 1, wLoko = 0, wHava = 0, havaT = 0, sonAdim = -1;
  return {
    uygula(dt, opts = {}) {
      if (!(dt > 0)) dt = 0.0001;
      const adim = Math.min(0.1, dt);
      const v = Math.max(0, opts.hiz ?? 0), havada = !!opts.havada;
      const yk = (k) => 1 - Math.exp(-k * adim);

      // karışım alanında kesim: v hangi iki klibin arasında
      let i0 = 0, i1 = 0, t = 0;
      if (v >= loko[loko.length - 1].v) { i0 = i1 = loko.length - 1; }
      else if (v > loko[0].v) {
        for (let i = 0; i < loko.length - 1; i++) if (v < loko[i + 1].v) { i0 = i; i1 = i + 1; t = (v - loko[i].v) / (loko[i + 1].v - loko[i].v); break; }
      }
      const L = lerp(loko[i0].L, loko[i1].L, t);
      if (v > 0.02) f = (f + adim * v / L) % 1;

      // hedef ağırlıklar ve yumuşatma
      wLoko += (sat((v - 0.05) / 0.55) - wLoko) * yk(v > 0.1 ? 9 : 6);
      wHava += ((havada ? 1 : 0) - wHava) * yk(havada ? 14 : 16);
      havaT = havada ? havaT + adim : 0;
      for (let i = 0; i < loko.length; i++) {
        const hedef = i === i0 && i === i1 ? 1 : i === i0 ? 1 - t : i === i1 ? t : 0;
        loko[i].w += (hedef - loko[i].w) * yk(10);
      }
      const lokoTop = loko.reduce((s, l) => s + l.w, 0) || 1;
      const yer = 1 - wHava;
      wBekle = bekle ? 1 - wLoko : 0;
      const lokoPay = bekle ? wLoko : 1;
      for (const l of loko) {
        l.a.time = ((f + l.sol) % 1) * l.T;
        l.a.setEffectiveWeight(yer * lokoPay * (l.w / lokoTop));
      }
      if (bekle) bekle.setEffectiveWeight(yer * wBekle);
      if (zipla) {
        zipla.time = K.zipla ? Math.min(K.zipla.duration * 0.999, havaT) : ziplaZaman;
        zipla.setEffectiveWeight(wHava);
      }
      mixer.update(adim);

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
    get secili() { return istenen; },
    get gorunen() { return glb && glb.ozellikler.yuklendi && yuklenen === istenen ? yuklenen : 'cizim'; },
    get hazir() { return glb ? glb.hazir : Promise.resolve(null); },
    get ozellikler() { return glb?.ozellikler.yuklendi && yuklenen === istenen ? glb.ozellikler : cizim.ozellikler; },
    cizim,
  };
  if (typeof window !== 'undefined') window.__oyuncuKarakter = api; // deneme betikleri
  return api;
}
