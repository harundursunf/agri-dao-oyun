// Ortak sürüş kamerası (araç, minibüs, 4x4 kipleri):
//  · takip: kritik sönümlü yay (konum), gecikmeli yön (virajda arkadan biraz dışa kayar), viraja önden bakış, hıza göre FOV,
//    darbede sarsıntı, yüksek hızda ve bozuk zeminde hafif titreşim, bina içine girmeme
//  · kabin: sürücü gözü (model.kabinGoz; yoksa araca göre varsayılan göz noktası), baş hareketleri (ivmede geri/ileri,
//    virajda yana, tümsekte sarsıntı), fareyle ya da parmakla etrafa bakma (bırakınca öne döner), near 0,05
//  · araç içi: model.direksiyon (rotation.z; + sola, tekerin görünen açısının ~19 katı, en çok ±540°), model.ibreler.hiz/devir, model.icGorunum
import * as THREE from './lib/three.module.js';

const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ');
let _sonKamera = '';
if (typeof window !== 'undefined') window.__kameraAd = () => _sonKamera; // deneme betikleri
const smo = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Varsayılan sürücü gözü (araç yerel: +x sol/sürücü, +y yukarı, +z ileri) — modelde kabinGoz yoksa
const GOZ = { varsayilan: [0.36, 1.16, 0.1], minibus: [0.52, 1.84, 1.62], arazi: [0.42, 1.78, 0.35], traktor: [0, 2.15, -0.35], kamyonet: [0.4, 1.5, 0.75], panelvan: [0.45, 1.72, 1.25] };

// direksiyon: tekerin görünen açısı dir × 1,5 (kipler/arac.js); simit onun ~19 katı döner, kilitte bir buçuk tur (±540°)
export const SIMIT_ORAN = 28.5, SIMIT_EN = 9.42, SIMIT_HIZ = 12.5;

export function surusKamerasiKur() {
  const d = {
    pos: new THREE.Vector3(), hiz: new THREE.Vector3(), ilk: true, fov: 60, kamYon: 0, sarsinti: 0, near: null,
    fareAci: 0, fareEgim: 0, fareBekleme: 0, bas: new THREE.Vector3(), basHiz: new THREE.Vector3(), t: 0, kabinde: false,
    oncekiEgim: 0, oncekiYatis: 0, dirGorsel: 0, dirHiz: 0, dirT: 0, basYaw: 0,
  };
  function fareIsle(girdi, dt, hizMs, kabin) {
    if (girdi.fare.surukle) {
      d.fareAci -= girdi.fare.dx * (kabin ? 0.005 : 0.006);
      d.fareEgim = Math.max(kabin ? -0.6 : -0.25, Math.min(kabin ? 0.5 : 0.65, d.fareEgim + girdi.fare.dy * 0.0045 * (kabin ? -1 : 1)));
      d.fareAci = Math.max(-2.4, Math.min(2.4, d.fareAci));
      d.fareBekleme = 1.4;
    } else if (d.fareBekleme > 0) d.fareBekleme = Math.max(0, d.fareBekleme - dt);
    else { const k = Math.abs(hizMs) > 1.5 ? 3.5 : 1.4; d.fareAci *= Math.exp(-k * dt); d.fareEgim *= Math.exp(-k * dt); }
  }
  function fovAyarla(kamera, hedef, dt) {
    d.fov += (hedef - d.fov) * Math.min(1, dt * 5);
    if (Math.abs(kamera.fov - d.fov) > 0.02) { kamera.fov = d.fov; kamera.updateProjectionMatrix(); }
  }
  function nearBirak(kamera) {
    if (d.near !== null) { kamera.near = d.near; kamera.updateProjectionMatrix(); d.near = null; }
  }
  return {
    sifirla() { d.ilk = true; d.fareAci = 0; d.fareEgim = 0; d.fareBekleme = 0; d.sarsinti = 0; d.basYaw = 0; },
    darbe(siddet) { d.sarsinti = Math.min(1.2, d.sarsinti + Math.max(0, siddet) * 0.45); },
    get kabinde() { return d.kabinde; },

    // araç içi göstergeler ve direksiyon (her karede; kabinde olmasa da dışarıdan görünebilir)
    icGuncelle(model, s) {
      if (!model) return;
      // direksiyon simidi: görünen teker açısı × 19, en çok ±540° (bir buçuk tur); ellerin çevirdiği gibi kısa ataletle izler
      const simdi = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, simdi - (d.dirT || simdi))); d.dirT = simdi;
      // simit bir insan elinin çevirebileceği hızdan hızlı dönmez (~2 tur/sn): avucuyla çeviren el (glb-surucu.js) inandırıcı kalır
      const son = Math.max(-SIMIT_EN, Math.min(SIMIT_EN, (s.dir ?? 0) * SIMIT_ORAN)), w = 13;
      const hedef = d.dirHedef = (d.dirHedef ?? son) + Math.max(-SIMIT_HIZ * dt, Math.min(SIMIT_HIZ * dt, son - (d.dirHedef ?? son)));
      // kritik sönümlü yay, kapalı çözüm (her FPS'te kararlı; adım adım tümleme düşük FPS'te merkezde titriyordu)
      const e = d.dirGorsel - hedef, a = d.dirHiz + w * e, u = Math.exp(-w * dt);
      d.dirGorsel = hedef + (e + a * dt) * u; d.dirHiz = (d.dirHiz - w * a * dt) * u;
      if (model.direksiyon) model.direksiyon.rotation.z = d.dirGorsel;
      model.ibreler?.hiz?.(Math.abs(s.hiz ?? 0) * 3.6);
      model.ibreler?.devir?.(s.rpm ?? 800);
      model.ibreler?.vites?.(s.vites); // dijital göstergeli araçlar (arac-kokpit.js): R, N ya da vites numarası
    },

    // takip kamerası. K: { geri, yuk, bakIleri, bakYuk }, dizin: bina kesişimi (kamera duvar içine girmesin)
    // İsteğe bağlı (4x4): K.yerPay kameranın zeminden en az yüksekliği (m; yoksa 1,45), K.hizCek hızlanınca geri çekilme oranı
    // (yoksa 0,1), K.enYakin araca en az uzaklık (m; kamera gövdenin içine girmesin), K.araziGor aradaki arazi aracı
    // örtmesin (kamera sırtın üstüne çıkar)
    takip(c, dt, { s, K, dizin = null, yuzey }) {
      const { kamera, girdi } = c;
      _sonKamera = K.ad ?? '';
      d.t += dt;
      if (d.kabinde) { d.kabinde = false; d.ilk = true; }
      nearBirak(kamera);
      kamera.up.set(0, 1, 0);
      fareIsle(girdi, dt, s.hiz, false);
      const v = Math.abs(s.hiz), hizOran = Math.min(1, v / 28);
      fovAyarla(kamera, (K.fov ?? 60) + (K.hizFov ?? 13) * hizOran + d.sarsinti * 2, dt);
      // yön gecikmesi: kamera aracın yönünü yavaşça izler (virajda aracın dışına doğru görünür), geri giderken dönmez
      if (d.ilk) d.kamYon = s.yon;
      let fark = s.yon - d.kamYon; fark = Math.atan2(Math.sin(fark), Math.cos(fark));
      d.kamYon += fark * Math.min(1, dt * (1.0 + v * 0.03)); // yavaş izler: virajda önce araç döner, kamera arkadan yetişir
      const yon = d.kamYon + d.fareAci + (K.aci ?? 0), fx = Math.sin(yon), fz = Math.cos(yon);
      const geri = K.geri * (1 + hizOran * (K.hizCek ?? 0.1)), yuk = K.yuk + d.fareEgim * geri * 0.65;
      const yerPay = K.yerPay ?? 1.45;
      let hx = s.x - fx * geri, hz = s.z - fz * geri, hy = s.y + yuk;
      if (dizin && K.geri < 30) {
        const tKes = dizin.kesisim?.(s.x, s.z, hx, hz);
        if (tKes !== null && tKes !== undefined) { const o = Math.max(0.28, tKes * 0.86); hx = s.x + (hx - s.x) * o; hz = s.z + (hz - s.z) * o; hy = s.y + Math.max(1.8, yuk * (0.65 + 0.35 * o)); }
      }
      hy = Math.max(hy, yuzey(hx, hz) + yerPay);
      if (K.araziGor) for (const tA of [0.3, 0.55, 0.8]) { // araçla kamera arasındaki sırt aracı örtmesin
        const yA = yuzey(s.x + (hx - s.x) * tA, s.z + (hz - s.z) * tA) + 0.35, yH = s.y + K.bakYuk;
        if (yA > yH + (hy - yH) * tA) hy = yH + (yA - yH) / tA;
      }
      // kritik sönümlü yay (hızla sertleşir: otoyolda kamera geride kalmaz)
      const w = girdi.fare.surukle ? 14 : (5.5 + Math.min(3, v * 0.08)) * (K.yay ?? 1); // K.yay: yay sertliği çarpanı (4x4: hızda geride kalmasın)
      if (d.ilk) { d.pos.set(hx, hy, hz); d.hiz.set(0, 0, 0); d.ilk = false; }
      else {
        _v.set(hx, hy, hz).sub(d.pos).multiplyScalar(w * w).addScaledVector(d.hiz, -2 * w);
        d.hiz.addScaledVector(_v, Math.min(dt, 0.05));
        d.pos.addScaledVector(d.hiz, Math.min(dt, 0.05));
      }
      d.pos.y = Math.max(d.pos.y, yuzey(d.pos.x, d.pos.z) + yerPay - 0.1);
      const tavan = c?.zemin?.tavanY?.(d.pos.x, d.pos.z) ?? null; if (tavan !== null) d.pos.y = Math.min(d.pos.y, tavan - 0.3); // alt geçidin içinde kamera tavanın altında
      if (K.enYakin) { // yay gecikmesiyle ya da fareyle kamera gövdeye girmesin
        const ex = d.pos.x - s.x, ez = d.pos.z - s.z, L = Math.hypot(ex, ez);
        if (L < K.enYakin && L > 1e-3) { d.pos.x = s.x + (ex / L) * K.enYakin; d.pos.z = s.z + (ez / L) * K.enYakin; }
      }
      // sarsıntı (darbe) + hızda/bozuk zeminde titreşim
      d.sarsinti *= Math.exp(-4.5 * dt);
      const titresim = smo(20, 31, v) * 0.012 + (s.zeminTur && s.zeminTur !== 'asfalt' ? Math.min(0.03, v * 0.0015) : 0);
      const a = d.sarsinti * 0.22 + titresim;
      kamera.position.set(d.pos.x + (Math.sin(d.t * 31) + Math.sin(d.t * 17.3)) * a * 0.5, d.pos.y + Math.sin(d.t * 27.1) * a, d.pos.z + Math.cos(d.t * 23.7) * a * 0.5);
      // bakış: kameranın kendi yönünde (aracın burnu değil; direksiyon kırınca görüntü araçla birlikte dönmez, yalnız araç döner)
      kamera.lookAt(s.x + fx * K.bakIleri, s.y + K.bakYuk, s.z + fz * K.bakIleri);
    },

    // kabin kamerası: model (kabinGoz, icGorunum, grup), tur (varsayılan göz için), s (sürüş durumu)
    kabin(c, dt, { s, model, grup = model?.grup, tur = 'varsayilan' }) {
      const { kamera, girdi } = c;
      _sonKamera = 'Kabin';
      d.t += dt;
      if (!d.kabinde) { d.kabinde = true; d.bas.set(0, 0, 0); d.basHiz.set(0, 0, 0); d.oncekiEgim = s.egim ?? 0; d.oncekiYatis = s.yatis ?? 0; }
      if (d.near === null) { d.near = kamera.near; kamera.near = 0.05; kamera.updateProjectionMatrix(); }
      fareIsle(girdi, dt, s.hiz, true);
      fovAyarla(kamera, 66 + Math.min(4, Math.abs(s.hiz) * 0.12), dt); // sürücü görüşü (direksiyon altta, torpido ortada, yol üstte); daha genişi direksiyonu balık gözü gibi büyütür
      model?.icGorunum?.(true);
      grup.updateMatrixWorld();
      // göz: modelin kabinGoz'ü ya da araca göre varsayılan
      if (model?.kabinGoz) model.kabinGoz(_v); else _v.set(...(GOZ[tur] ?? GOZ.varsayilan)).applyMatrix4(grup.matrixWorld);
      // baş hareketleri (araç yerel ekseninde): ivmede geri/ileri, virajda dışa, tümsekte dikey sarsıntı (yaylı)
      const ivme = s.ivmeSon ?? 0, yanal = (s.hiz ?? 0) * (s.yawHiz ?? 0);
      const egimHiz = ((s.egim ?? 0) - d.oncekiEgim) / Math.max(dt, 1e-3), yatisHiz = ((s.yatis ?? 0) - d.oncekiYatis) / Math.max(dt, 1e-3);
      d.oncekiEgim = s.egim ?? 0; d.oncekiYatis = s.yatis ?? 0;
      const hedef = _v2.set(Math.max(-0.07, Math.min(0.07, yanal * 0.006)), Math.max(-0.04, Math.min(0.04, -Math.abs(egimHiz) * 0.01)), Math.max(-0.06, Math.min(0.05, -ivme * 0.007)));
      const w = 9;
      d.basHiz.addScaledVector(hedef.sub(d.bas).multiplyScalar(w * w).addScaledVector(d.basHiz, -2 * w * 0.7), Math.min(dt, 0.05));
      d.basHiz.y += -Math.abs(yatisHiz) * 0.02 * (Math.random() - 0.5);
      d.bas.addScaledVector(d.basHiz, Math.min(dt, 0.05));
      grup.getWorldQuaternion(_q);
      _v.add(_v2.copy(d.bas).applyQuaternion(_q));
      // hafif motor titreşimi ve bozuk zemin
      const v = Math.abs(s.hiz ?? 0), tit = (s.zeminTur && s.zeminTur !== 'asfalt' ? Math.min(0.012, v * 0.0008) : smo(22, 31, v) * 0.004) + 0.0006;
      _v.y += Math.sin(d.t * 33) * tit;
      kamera.position.copy(_v);
      // bakış: aracın ilerisi + fare/parmak (yaw ±135°, eğim); gövdeyle birlikte yatar
      // viraja bakış: sürücü direksiyonu kırınca başını dönüş yönüne biraz çevirir (en çok ~8°; yavaşta daha çok)
      const yawHedef = Math.max(-0.14, Math.min(0.14, (s.dir ?? 0) * (0.45 - Math.min(0.25, v * 0.012)) + (s.yawHiz ?? 0) * 0.12));
      d.basYaw += (yawHedef - d.basYaw) * Math.min(1, dt * 3.5);
      _e.set(0.155 - d.fareEgim * 0.9, d.fareAci + d.basYaw, 0, 'YXZ'); // +x: aşağı (~9°: gösterge ve torpido görünsün), y: sola
      _q.multiply(_q2.setFromEuler(_e));
      kamera.quaternion.copy(_q);
      // three.js kamerası -z'ye bakar; aracın ilerisi +z: 180° çevir
      kamera.rotateY(Math.PI);
      kamera.up.set(0, 1, 0);
      c.renderer.kabinde = true; // köşe gölgesi (stiller/canli.js) kabinde kapalı
      model?.aynalar?.ciz(c.renderer, c.sahne, kamera); // gerçek aynalar (arac-ayna.js): her karede sırayla biri tazelenir
    },

    // kabinden çık (kip değişince ya da dış kameraya geçince)
    birak(c, model) {
      nearBirak(c.kamera); if (c.renderer) c.renderer.kabinde = false;
      model?.icGorunum?.(false);
      c.kamera.up.set(0, 1, 0);
      d.kabinde = false; d.ilk = true;
    },
  };
}
