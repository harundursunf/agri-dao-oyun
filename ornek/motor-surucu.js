// Motosiklet sürücüsü: seçilen GLB oyuncu karakteri (glb-karakter.js) selede oturur; gövde öne eğik (süper sport duruşu),
// elleri elciklere (ön takımla döner), ayak tabanları basamaklara IK ile gider; başında kodla çizilmiş kask (parlak
// kabuk, füme vizör, çene kısmı, arkada küçük rüzgârlık).
//   motorSurucuKur(model, { mobil }) → { guncelle(dt, d), icGorunum(acik), gizle() }
//   d: { s (sürüş), yatis (motosiklet yatışı, + sağa), dur (0..1: durmuş), elcikler: [sol, sağ] Object3D }
//   - virajda kalça ve gövde içeri kayar (hang-off), baş ufka doğru dik kalmaya çalışır
//   - dururken sol ayak yere iner (motosiklet hafif sola yaslanır)
//   - kask kamerası (icGorunum): baş ve kask gizlenir, kameranın çevresi kesilir (KESME), eller ve ön kollar görünür
//   Karakter 'cizim' seçiliyse ya da GLB yüklenemezse sürücü görünmez (motosiklet yine sürülür).
// Model yerel eksenleri (yatGrup): +Z ileri, +X sol, +Y yukarı.
import * as THREE from './lib/three.module.js';
import { glbKopya, gevsekEl, secimDurumu, KESME } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, yonelt, ikiKemikIK } from './iskelet-ik.js';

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
    for (const [b, q] of gevsekEl(kemik, k.klipler, 1)) b.quaternion.copy(q); // eller elciği kavrar
    model.updateMatrixWorld(true);
    temel = new Map(Object.values(kemik).map((b) => [b, b.quaternion.clone()]));
    for (const y of ['l', 'r']) {
      const sx = y === 'l' ? 1 : -1;
      kollar.push({ sx, ust: B(`upperarm_${y}`), alt: B(`lowerarm_${y}`), uc: B(`hand_${y}`), orta: B(`middle_01_${y}`) });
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

  // her kare: temel duruş, hang-off, kollar ve bacaklar IK
  const _hedef = new THREE.Vector3(), _ileri = new THREE.Vector3(), _yuk = new THREE.Vector3();
  function poz(d) {
    for (const [b, q] of temel) b.quaternion.copy(q);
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
    // kollar: bilek elciğin hemen arkasında, el elciği sarar
    const el = d.elcikler ?? motor.elcikler;
    kollar.forEach((z, i) => {
      if (!z.ust || !z.alt || !z.uc || !el?.[i]) return;
      el[i].getWorldPosition(_hedef);
      const tut = _w.copy(_hedef);
      _hedef.addScaledVector(_ileri, -0.055).addScaledVector(_yuk, 0.012).addScaledVector(eksen(1, 0, 0), z.sx * 0.01);
      _k.copy(eksen(z.sx * 0.9, -0.5, -0.6));
      ikiKemikIK(z.ust, z.alt, z.uc, _hedef, _k);
      if (z.orta) yonelt(z.uc, z.orta, tut.addScaledVector(_ileri, 0.03).addScaledVector(_yuk, -0.01));
    });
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

  // kask kamerası: baş ve kask gizli; kameranın çevresi (boyun, omuzlar) çizilmez, ön kollar ve eller görünür
  function basGizle() {
    if (bas) bas.scale.setScalar(icte ? 1e-4 : 1);
    if (kask) kask.visible = !icte;
    for (const m of basAglar) m.visible = !icte;
    if (icte && model?.visible) {
      const g = motor.kabinGoz(_v);
      KESME.value.set(g.x, g.y, g.z, 0.36); KESME.sahip = yat;
    } else if (KESME.sahip === yat) { KESME.value.w = 0; KESME.sahip = null; }
  }

  return {
    guncelle,
    icGorunum(acik) { icte = !!acik; if (gorunur) basGizle(); model?.updateMatrixWorld(true); },
    gizle() { if (model) model.visible = false; gorunur = false; if (KESME.sahip === yat) { KESME.value.w = 0; KESME.sahip = null; } },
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
