// Motosiklet sürücüsü: seçilen GLB oyuncu karakteri (glb-karakter.js) selede oturur; gövde öne eğik (süper sport duruşu),
// elleri elciklere (ön takımla döner), ayak tabanları basamaklara IK ile gider; başında kodla çizilmiş kask (parlak
// kabuk, füme vizör, çene kısmı, arkada küçük rüzgârlık).
//   motorSurucuKur(model, { mobil }) → { guncelle(dt, d), icGorunum(acik), gizle() }
//   d: { s (sürüş), yatis (motosiklet yatışı, + sağa), dur (0..1: durmuş), elcikler: [sol, sağ] Object3D }
//   - virajda kalça ve gövde içeri kayar (hang-off), baş ufka doğru dik kalmaya çalışır
//   - dururken sol ayak yere iner (motosiklet hafif sola yaslanır)
//   - eller: avuç elciğin arkasından ve üstünden yaslanır, parmaklar önden sarar; el, elciğin eksenine göre döner (elcik
//     userData.eksen), bileğin burulması ön kola dağılır; kol yetişmezse gövde öne eğilir
//   - kask kamerası (icGorunum): baş ve kask gizlenir, boyun yakanın içine toplanır; gövde, kollar ve eller olduğu gibi çizilir
//   Karakter 'cizim' seçiliyse ya da GLB yüklenemezse sürücü görünmez (motosiklet yine sürülür).
// Model yerel eksenleri (yatGrup): +Z ileri, +X sol, +Y yukarı.
import * as THREE from './lib/three.module.js';
import { glbKopya, gevsekEl, secimDurumu } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, dunyadaOtele, yonelt, ikiKemikIK } from './iskelet-ik.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _ax = new THREE.Vector3();
const _p = new THREE.Vector3(), _gq = new THREE.Quaternion(), _s = new THREE.Vector3(), _k = new THREE.Vector3();

// Varsayılan oturuş düzeni (süper sport); motosiklet model.surucuDuzen ile değiştirir
const DUZEN = {
  sele: [0, 0.935, -0.255],          // kalça (pelvis kemiği) hedefi
  basamak: [0.222, 0.36, -0.225],    // ayak basamağı (sol; sağ aynası)
  ayakYer: [0.34, 0.11, -0.06],      // dururken sol ayak
  egim: { pelvis: 0.3, spine_01: 0.4, spine_02: 0.22, spine_03: 0.14, neck_01: -0.56, head: -0.5 }, // gövde öne eğimi
  tuck: 0.2,                         // hızda ek eğilme
};
const OMUZ = [-0.27, -0.16]; // kask kamerasında omuzların göze göre yeri (yukarı, ileri; m)
const SIK = 0.8, ELCIK_R = 0.0175, BILEK_KALK = 0.25; // parmak sıkılığı (0 açık, 1 yumruk); elcik yarıçapı (m); bileğin geriye kalkışı (rad)
const sinir = (x, a, b) => Math.max(a, Math.min(b, x));

function kaskGeometrisi(mobil) {
  const g = new THREE.SphereGeometry(1, mobil ? 16 : 28, mobil ? 12 : 20);
  const p = g.attributes.position, n = p.count, renk = new Float32Array(n * 3);
  const kabuk = new THREE.Color('#e8e9eb'), serit = new THREE.Color('#c1121b'), vizor = new THREE.Color('#0d141c'), cene = new THREE.Color('#1a1b1e');
  for (let i = 0; i < n; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const c = y > 0.05 && Math.abs(x) < 0.16 && z < 0.55 ? serit
      : z > 0.3 && y > -0.32 && y < 0.3 && Math.abs(x) < 0.82 ? vizor
        : z > 0.25 && y <= -0.32 ? cene : kabuk;
    if (y < -0.62) y = -0.62 + (y + 0.62) * 0.15;      // boyun açıklığı (düz alt)
    if (z > 0.2 && y < -0.2) z += 0.08 * (z - 0.2);     // çene öne çıkık
    p.setXYZ(i, x * 0.15, y * 0.158, z * 0.175);
    renk.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(renk, 3));
  g.computeVertexNormals();
  return g;
}

export function motorSurucuKur(motor, { mobil = false } = {}) {
  const yat = motor.yatGrup;
  const D = { ...DUZEN, ...(motor.surucuDuzen ?? {}) };
  const SELE = D.sele, BASAMAK = D.basamak;
  let durum = 'bos', kod = null, model = null, kemik = null, temel = null, kask = null, bas = null, basAglar = [];
  let icte = false, gorunur = false, kalcaX0 = 0, gozYerel = null;
  const kollar = [], bacaklar = [];

  async function yukle(ad) {
    durum = 'yukleniyor'; kod = ad;
    try {
      const k = await glbKopya(ad, { mobil, golge: true });
      if (kod !== ad) return;
      model = k.model; kemik = k.kemik;
      model.visible = false;
      model.traverse((o) => {
        if (!o.isMesh) return;
        if (/^(kirpikler|sac)$/i.test(o.name)) o.visible = false; // kaskın içinde
        else if (/^gozler$/i.test(o.name)) basAglar.push(o);
      });
      yat.add(model);
      kur(k);
      durum = 'hazir';
    } catch (e) {
      console.warn('[motor sürücüsü] GLB yüklenemedi:', e?.message ?? e);
      durum = 'hata';
    }
  }

  function kur(k) {
    const B = (a) => kemik[a];
    yat.updateMatrixWorld(true);
    model.updateMatrixWorld(true);
    yat.matrixWorld.decompose(_p, _gq, _s);
    const eksen = (x, y, z) => _ax.set(x, y, z).applyQuaternion(_gq).normalize();
    const yerel = (o, v = new THREE.Vector3()) => yat.worldToLocal(dunyaKonum(o, v));

    bas = B('head');

    // kalça seleye
    const kc = yerel(B('pelvis'));
    model.position.x += SELE[0] - kc.x; model.position.y += SELE[1] - kc.y; model.position.z += SELE[2] - kc.z;
    kalcaX0 = model.position.x;
    model.updateMatrixWorld(true);
    // duruş: kalça öne devrilir, sırt öne eğilir (~45°), boyun ve baş geri kalkar (yola bakar)
    const don = (ad, a, x = 1, y = 0, z = 0) => { if (B(ad)) dunyadaDondur(B(ad), _q.setFromAxisAngle(eksen(x, y, z), a)); };
    for (const [ad, a] of Object.entries(D.egim)) don(ad, a);
    // omuzlar hafif öne-aşağı (elciklere uzanır)
    don('clavicle_l', 0.25, 0, 0, 1); don('clavicle_r', -0.25, 0, 0, 1);
    const yumruk = gevsekEl(kemik, k.klipler, 1); // parmaklar: dinlenme duruşu açık avuç, bekleme klibi yumruk; kavrama arada
    for (const [b, q] of yumruk) b.quaternion.slerp(q, /^thumb/.test(b.name) ? SIK * 0.9 : SIK);
    model.updateMatrixWorld(true);
    temel = new Map(Object.values(kemik).map((b) => [b, [b.quaternion.clone(), b.position.clone()]]));
    for (const y of ['l', 'r']) {
      const sx = y === 'l' ? 1 : -1;
      const z = { y, sx, ust: B(`upperarm_${y}`), alt: B(`lowerarm_${y}`), uc: B(`hand_${y}`), orta: B(`middle_01_${y}`), p: new THREE.Vector3(), q: new THREE.Quaternion() };
      if (z.ust && z.alt && z.uc && z.orta) {
        // elin kendi eksenleri: F bilek → orta parmak kökü, S serçe → işaret, avuç F × S yanında (sol) ya da tersinde (sağ)
        const w = dunyaKonum(z.uc), F = dunyaKonum(z.orta).sub(w), S = dunyaKonum(B(`index_01_${y}`) ?? z.uc).sub(dunyaKonum(B(`pinky_01_${y}`) ?? z.uc));
        z.L = F.length(); F.normalize(); S.addScaledVector(F, -S.dot(F)).normalize();
        const q = new THREE.Quaternion(); z.uc.matrixWorld.decompose(_v, q, _w);
        z.elTers = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, S, F.clone().cross(S))).invert().multiply(q);
        z.boy = dunyaKonum(z.ust).distanceTo(dunyaKonum(z.alt)) + dunyaKonum(z.alt).distanceTo(w);
        kollar.push(z);
      }
      bacaklar.push({ sx, ust: B(`thigh_${y}`), alt: B(`calf_${y}`), uc: B(`foot_${y}`), parmak: B(`ball_${y}`) });
    }

    // kask: baş kemiğine bağlı; dünyada başın ortasında, motosikletin yönünde
    kask = new THREE.Mesh(kaskGeometrisi(mobil), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, metalness: 0.15 }));
    kask.name = 'motor_kask'; kask.castShadow = true;
    kask.material.userData.outlineParameters = { visible: false };
    // göz: baş kemiğinin (boyun üstü) ~7 cm üstü, ~9 cm önü (duruşta baş dik)
    const basD = dunyaKonum(bas);
    const ofs = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(_gq); // birim değil: kaydırma
    const gozD = basD.clone().add(ofs(0, 0.075, 0.095));
    gozYerel = bas.worldToLocal(gozD.clone());
    const merkez = basD.clone().add(ofs(0, 0.075, 0.03));
    const dm = new THREE.Matrix4().compose(merkez, _gq.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.2)), new THREE.Vector3(1, 1, 1));
    const yerelM = bas.matrixWorld.clone().invert().multiply(dm);
    yerelM.decompose(kask.position, kask.quaternion, kask.scale);
    bas.add(kask);
    // rüzgârlık (kaskın arkasında küçük kanat)
    if (D.kask === 'kros') { // kros kaskı: önde uzun siperlik
      const sg = new THREE.BoxGeometry(0.2, 0.012, 0.13); sg.translate(0, 0.0, 0.065); sg.rotateX(0.32); sg.translate(0, 0.115, 0.1);
      const sm = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({ color: '#c1121b', roughness: 0.35 }));
      sm.castShadow = true; kask.add(sm);
    }
    const rg = new THREE.BoxGeometry(0.11, 0.018, 0.06); rg.translate(0, 0.095, -0.15); rg.rotateX(-0.25);
    const rm = new THREE.Mesh(rg, new THREE.MeshStandardMaterial({ color: '#0e0f11', roughness: 0.2 }));
    kask.add(rm);
    guncelle(0, { s: {}, yatis: 0, dur: 1, elcikler: motor.elcikler });
  }

  // Elciği kavrayan elin yeri ve dönüşü (z.p bilek, z.q el kemiği): elcik ekseni boyunca başparmak içeride; avuç elciğe arkadan
  // ve üstten yaslanır. Elin eğimi omuz–elcik doğrultusundan gelir (bilek az bükülür), elcik ekseniyle biraz çapraz tutar.
  const _t = new THREE.Vector3(), _A = new THREE.Vector3(), _F = new THREE.Vector3(), _P = new THREE.Vector3(), _S = new THREE.Vector3();
  const _m = new THREE.Matrix4(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
  function kavra(z, elcik) {
    elcik.updateWorldMatrix(true, false);
    _A.copy(elcik.userData.eksen).transformDirection(elcik.matrixWorld); _hedef.setFromMatrixPosition(elcik.matrixWorld);
    _S.copy(_A).negate(); // serçe → işaret: içe
    _F.subVectors(_hedef, dunyaKonum(z.ust, _w)).normalize();
    const capraz = sinir(_F.dot(_S), 0.05, 0.38);
    _F.addScaledVector(_S, -_F.dot(_S)).normalize();
    _P.crossVectors(_F, _S).multiplyScalar(z.sx); // avucun baktığı yön
    _F.multiplyScalar(Math.cos(BILEK_KALK)).addScaledVector(_P, -Math.sin(BILEK_KALK));
    _F.multiplyScalar(Math.cos(capraz)).addScaledVector(_S, Math.sin(capraz)).normalize();
    _S.addScaledVector(_F, -_S.dot(_F)).normalize(); _P.crossVectors(_F, _S);
    z.q.setFromRotationMatrix(_m.makeBasis(_F, _S, _P)).multiply(z.elTers); _P.multiplyScalar(z.sx);
    z.p.copy(_hedef).addScaledVector(_F, -z.L * 0.88).addScaledVector(_P, -(ELCIK_R + 0.010));
    (z.F ??= new THREE.Vector3()).copy(_F);
  }
  const eksik = (z) => z.p.distanceTo(dunyaKonum(z.ust, _w)) - z.boy * 0.985; // kolun yetişmediği uzaklık (m)

  // her kare: temel duruş, hang-off, kollar ve bacaklar IK
  const _hedef = new THREE.Vector3(), _ileri = new THREE.Vector3(), _yuk = new THREE.Vector3();
  function poz(d) {
    for (const [b, [q, p]] of temel) { b.quaternion.copy(q); b.position.copy(p); }
    const yatis = d.yatis ?? 0, dur = d.dur ?? 0, hiz = Math.abs(d.s?.hiz ?? 0);
    // hang-off: kalça virajın içine (yatış sola → +x), yatışla orantılı
    const ic = sinir(-yatis * 0.14, -0.075, 0.075) * (1 - dur);
    model.position.x = kalcaX0 + ic;
    model.updateMatrixWorld(true);
    yat.matrixWorld.decompose(_p, _gq, _s);
    const eksen = (x, y, z) => _ax.set(x, y, z).applyQuaternion(_gq).normalize();
    _ileri.set(0, 0, 1).applyQuaternion(_gq); _yuk.set(0, 1, 0).applyQuaternion(_gq);
    // gövde virajın içine biraz daha yatar; hızlanınca biraz daha eğilir (rüzgâr)
    const tuck = sinir((hiz - 15) / 40, 0, 1) * D.tuck;
    if (kemik.spine_02) dunyadaDondur(kemik.spine_02, _q.setFromAxisAngle(eksen(0, 0, 1), yatis * 0.32 * (1 - dur)));
    if (tuck > 0 && kemik.spine_01) dunyadaDondur(kemik.spine_01, _q.setFromAxisAngle(eksen(1, 0, 0), tuck));
    // baş: ufka doğru (motosikletin yatışının bir kısmını geri alır), tuck'ta yukarı bakar
    if (bas) dunyadaDondur(bas, _q.setFromAxisAngle(eksen(0, 0, 1), -yatis * 0.45));
    if (tuck > 0 && kemik.neck_01) dunyadaDondur(kemik.neck_01, _q.setFromAxisAngle(eksen(1, 0, 0), -tuck * 0.9));
    const el = d.elcikler ?? motor.elcikler;
    if (el?.length > 1 && kollar.length > 1) {
      if (icte && motor.GOZ) { // kask kamerasında omuzlar gözün altına ve arkasına gelir (yaka kameranın içine girmesin); kayma bele yayılır
        _t.copy(dunyaKonum(kollar[0].ust, _v)).add(dunyaKonum(kollar[1].ust, _w)).multiplyScalar(-0.5);
        if (typeof window !== 'undefined' && window.__elOlc) window.__elOlc.omuz = yat.worldToLocal(_t.clone().negate()).toArray().map((v) => +v.toFixed(2)); // deneme
        _t.add(yat.localToWorld(_w.set(motor.GOZ[0], motor.GOZ[1] + OMUZ[0], motor.GOZ[2] + OMUZ[1]))).multiplyScalar(1 / 3);
        for (const ad of ['spine_01', 'spine_02', 'spine_03']) if (kemik[ad]) dunyadaOtele(kemik[ad], _t);
      }
      for (const z of kollar) kavra(z, el[z.sx > 0 ? 0 : 1]);
      // kol yetişmiyorsa (durunca gidon kırık) gövde o yana döner ve öne eğilir, kalanı omuzdan
      const e = Math.max(...kollar.map(eksik));
      if (e > 0 && kemik.spine_03) {
        const z = kollar.reduce((a, b) => (eksik(a) > eksik(b) ? a : b));
        dunyadaDondur(kemik.spine_03, _q.setFromAxisAngle(eksen(0, 1, 0), -z.sx * Math.min(0.35, e / 0.17)));
        if (eksik(z) > 0) dunyadaDondur(kemik.spine_01, _q.setFromAxisAngle(eksen(1, 0, 0), Math.min(0.3, eksik(z) / 0.35)));
      }
      for (const z of kollar) {
        kavra(z, el[z.sx > 0 ? 0 : 1]);
        const acik = eksik(z);
        if (acik > 0) dunyadaOtele(z.ust, _t.subVectors(z.p, dunyaKonum(z.ust, _w)).normalize().multiplyScalar(Math.min(0.1, acik)));
        _k.copy(eksen(z.sx * 0.9, -0.5, -0.6)); // dirsek dışa-aşağı-geriye
        ikiKemikIK(z.ust, z.alt, z.uc, _t.copy(z.p), _k);
        // bileğin burulması ön kola dağılır (yoksa bilek derisi burkulur)
        z.uc.matrixWorld.decompose(_w, _q2, _s); _q3.copy(z.q).multiply(_q2.invert());
        dunyaKonum(z.uc, _w).sub(dunyaKonum(z.alt, _v)).normalize();
        let bur = 2 * Math.atan2(_q3.x * _w.x + _q3.y * _w.y + _q3.z * _w.z, _q3.w); bur -= Math.round(bur / (2 * Math.PI)) * 2 * Math.PI;
        dunyadaDondur(z.alt, _q.setFromAxisAngle(_w, bur * 0.55));
        if (typeof window !== 'undefined' && window.__elOlc) window.__elOlc[z.y] = { uzak: +(dunyaKonum(z.uc, _v).distanceTo(z.p) * 100).toFixed(2), acik: +(acik * 100).toFixed(1), kol: +(dunyaKonum(z.ust, _v).distanceTo(z.p) / z.boy).toFixed(2), bur: +(bur * 57.3).toFixed(0), bilek: +(_w.angleTo(z.F) * 57.3).toFixed(0) }; // deneme
        z.uc.matrixWorld.decompose(_w, _q2, _s); dunyadaDondur(z.uc, _q3.copy(z.q).multiply(_q2.invert()));
      }
    }
    // bacaklar: ayak tabanı basamakta; dururken sol ayak yere
    bacaklar.forEach((z) => {
      if (!z.ust || !z.alt || !z.uc) return;
      const yer = z.sx > 0 ? dur : 0;
      const bx = BASAMAK[0] * z.sx, by = BASAMAK[1], bz = BASAMAK[2];
      const ayakBasamak = [bx - z.sx * 0.012, by + 0.075, bz - 0.11];
      const ayakYer = D.ayakYer;
      const t = [ayakBasamak[0] + (ayakYer[0] - ayakBasamak[0]) * yer, ayakBasamak[1] + (ayakYer[1] - ayakBasamak[1]) * yer, ayakBasamak[2] + (ayakYer[2] - ayakBasamak[2]) * yer];
      yat.localToWorld(_hedef.set(...t));
      _k.copy(eksen(z.sx * (0.45 + 0.3 * yer), 0.25, 1));
      ikiKemikIK(z.ust, z.alt, z.uc, _hedef, _k);
      if (z.parmak) {
        const uc = yer > 0.5 ? [ayakYer[0] + 0.01, 0.02, ayakYer[2] + 0.13] : [bx, by + 0.012, bz + 0.03];
        yonelt(z.uc, z.parmak, yat.localToWorld(_w.set(...uc)));
      }
    });
  }

  function guncelle(dt, d) {
    const istenen = secimDurumu.kod;
    if (istenen === 'cizim') { if (model) model.visible = false; gorunur = false; return; }
    if (kod !== istenen && durum !== 'yukleniyor') {
      if (model) { yat.remove(model); model = null; }
      kollar.length = 0; bacaklar.length = 0; basAglar = [];
      durum = 'bos';
    }
    if (durum === 'bos') yukle(istenen);
    if (durum !== 'hazir' || !model) return;
    model.visible = true; gorunur = true;
    poz(d);
    basGizle();
  }

  // kask kamerası: baş ve kask gizli, boyun köküne toplanır (yaka içe kapanır); gövde kendi yerinde, eksiksiz çizilir
  function basGizle() {
    if (bas) bas.scale.setScalar(icte ? 1e-4 : 1);
    if (kemik?.neck_01) kemik.neck_01.scale.setScalar(icte ? 0.03 : 1);
    if (kask) kask.visible = !icte;
    for (const m of basAglar) m.visible = !icte;
  }

  return {
    guncelle,
    icGorunum(acik) { icte = !!acik; if (gorunur) basGizle(); model?.updateMatrixWorld(true); },
    gizle() { if (model) model.visible = false; gorunur = false; },
    // kask kamerası için göz (yatGrup yerelinde); sürücü yoksa null
    goz(v) {
      if (durum !== 'hazir' || !bas || !gozYerel) return null;
      const s = bas.scale.x; bas.scale.setScalar(1); bas.updateMatrixWorld(true);
      bas.localToWorld(v.copy(gozYerel));
      bas.scale.setScalar(s); bas.updateMatrixWorld(true);
      return v;
    },
  };
}
