// Sandalyede oturan oyuncu (konuşmalarda). Seçili GLB karakterin (glb-karakter.js) bir kopyası bekleme duruşundan oturtulur:
// kalça oturak tahtasının üstüne (iskeletli köşelerden ölçülür), ayaklar IK ile yere, eller dizlerin üstüne; baş her karede
// bakılan noktaya döner, konuşurken hafifçe sallanır. Seçim 'cizim' ise ya da GLB yüklenemezse çizim oyuncu (oyuncu-karakter.js)
// kendi oturuş duruşuyla kullanılır.
//   const o = oturanOyuncuKur({ oturakUst, mobil }); sandalye.add(o.grup);   // sandalye yereli: +z ön, oturak (0, oturakUst, 0)
//   await o.hazirla();  o.goster(true);  o.guncelle(dt, bakisDunya, seviye)
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { glbKopya, gevsekEl, secimDurumu } from './glb-karakter.js';
import { oyuncuKarakteriOlustur } from './oyuncu-karakter.js';
import { dunyaKonum, dunyadaDondur, ikiKemikIK, yonelt } from './iskelet-ik.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _ax = new THREE.Vector3();
const _gq = new THREE.Quaternion();

// Nesnenin bütün ağlarının (iskelet uygulanmış) köşeleri, ust'un yerel uzayında, TEK geçişte dizi olarak.
// İskelet uygulamak telefonda pahalı: büyük ağlarda her 3. köşe yeter (ölçüm cm düzeyinde).
function koseDizisi(nesne, ust) {
  nesne.updateWorldMatrix(true, true);
  const ters = new THREE.Matrix4().copy(ust.matrixWorld).invert(), P = [];
  nesne.traverse((o) => {
    if (!o.isMesh || !o.visible || !o.geometry?.attributes?.position) return;
    const n = o.geometry.attributes.position.count, adim = n > 1500 ? 3 : 1;
    for (let i = 0; i < n; i += adim) {
      o.getVertexPosition(i, _v).applyMatrix4(o.matrixWorld).applyMatrix4(ters);
      P.push(_v.x, _v.y, _v.z);
    }
  });
  return P;
}
// ayak tabanı, (yükseklik aralığında) en arka nokta, oturak izdüşümünde kalça/uyluk altı
function oturusOlcu(P, oturakUst, oturakEn, arkaY0, arkaY1) {
  let ayak = Infinity, arka = Infinity, kalca = Infinity;
  for (let i = 1; i < P.length; i += 3) if (P[i] < ayak) ayak = P[i];
  const y0 = arkaY0 ?? ayak + 0.3, y1 = arkaY1 ?? ayak + 1.0;
  for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 0.22 && P[i + 1] > y0 && P[i + 1] < y1 && P[i + 2] < arka) arka = P[i + 2];
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i], y = P[i + 1], z = P[i + 2];
    if (Math.abs(x) < oturakEn / 2 && z > arka - 0.01 && z < arka + oturakEn * 0.8 && y > ayak + 0.2 && y < kalca) kalca = y;
  }
  return { ayak, arka, kalca };
}

// karakter: oyuncunun seçimi yerine belli bir GLB (ör. 'apo'); cizimYok: GLB yüklenemezse çizim oyuncuya düşmez (tur null kalır);
// aksesuar({ THREE, model, bas, mobil }): GLB kopyası dinlenme duruşunda, sandalyeye oturtulmadan önce çağrılır (kasket, bıyık…)
export function oturanOyuncuKur({ oturakUst = 0.45, oturakEn = 0.42, mobil = AYAR.mobil, karakter = null, cizimYok = false, aksesuar = null } = {}) {
  const grup = new THREE.Group(); grup.name = 'oturan_oyuncu'; grup.visible = false;
  let tur = null, model = null, kemik = null, temel = null, cizim = null, soz = null, t = 0;
  const B = (a) => kemik?.[a];

  async function hazirla() {
    if (soz) return soz;
    soz = (async () => {
      const kod = karakter ?? secimDurumu.kod;
      if (kod !== 'cizim') {
        try {
          const k = await glbKopya(kod, { mobil, golge: !mobil });
          model = k.model; kemik = k.kemik;
          if (aksesuar) { model.updateMatrixWorld(true); aksesuar({ THREE, model, bas: kemik.head, mobil }); }
          grup.add(model);
          oturtGlb(k);
          tur = 'glb';
          return true;
        } catch (e) { console.warn('[oturan oyuncu] GLB yok, çizim kullanılıyor:', e?.message ?? e); model?.removeFromParent(); model = null; kemik = null; }
      }
      if (cizimYok) return false;
      cizim = oyuncuKarakteriOlustur();
      grup.add(cizim.grup);
      cizim.animasyon(0.016, { oturuyor: true });
      yerlestir(cizim.grup);
      tur = 'cizim';
      return true;
    })();
    return soz;
  }

  // ayak tabanı yerde, kalça/uyluk altı oturakta, gövdenin arkası arkalığın önünde (sandalye yereli)
  function yerlestir(nesne) {
    const { arka, kalca } = oturusOlcu(koseDizisi(nesne, grup), oturakUst, oturakEn);
    nesne.position.y += oturakUst + 0.008 - kalca;
    nesne.position.z += -oturakEn / 2 + 0.035 - arka;
    nesne.updateWorldMatrix(true, true);
  }

  function oturtGlb(k) {
    const yerel = (o, v = new THREE.Vector3()) => grup.worldToLocal(dunyaKonum(o, v));
    const dunya = (x, y, z, v = new THREE.Vector3()) => grup.localToWorld(v.set(x, y, z));
    const eksen = (x, y, z) => { grup.matrixWorld.decompose(_w, _gq, _v); return _ax.set(x, y, z).applyQuaternion(_gq).normalize(); };
    grup.updateWorldMatrix(true, true);
    // bekleme duruşunun ilk karesi (kollar aşağıda)
    const bekle = k.klipler.find((c) => c.name === 'bekle') ?? k.klipler[0];
    for (const iz of bekle?.tracks ?? []) {
      const [ad, oz] = iz.name.split('.'); const b = kemik[ad];
      if (b && oz === 'quaternion') b.quaternion.fromArray(iz.values, 0);
    }
    model.updateMatrixWorld(true);
    // kalça oturağın üstüne, biraz geride; gövde hafif öne (sohbet)
    const p = yerel(B('pelvis'));
    model.position.x -= p.x; model.position.z += -0.04 - p.z; model.position.y += oturakUst + 0.1 - p.y;
    model.updateMatrixWorld(true);
    if (B('spine_01')) dunyadaDondur(B('spine_01'), _q.setFromAxisAngle(eksen(1, 0, 0), 0.06));
    model.updateMatrixWorld(true);
    const bacaklar = () => {
      for (const y of ['l', 'r']) {
        const ust = B(`thigh_${y}`), alt = B(`calf_${y}`), uc = B(`foot_${y}`), parmak = B(`ball_${y}`);
        if (!ust || !alt || !uc) continue;
        const u = yerel(ust), uyluk = u.distanceTo(yerel(alt));
        ikiKemikIK(ust, alt, uc, dunya(u.x * 1.25, 0.09, u.z + uyluk * 1.22), eksen(0, 0.8, 0.6)); // ayak dizin biraz önünde: diz kalçadan çok yükselmez
        if (parmak) yonelt(uc, parmak, dunyaKonum(uc).add(eksen(0, -0.22, 1).multiplyScalar(0.12)));
      }
      model.updateMatrixWorld(true);
    };
    bacaklar();
    // gövde ağının köşelerine göre oturağa oturt, bacakları yeniden yere indir
    yerlestirGovde(); bacaklar(); yerlestirGovde(); bacaklar();
    // eller dizlere yakın, uyluğun üstünde
    for (const y of ['l', 'r']) {
      const ust = B(`upperarm_${y}`), alt = B(`lowerarm_${y}`), uc = B(`hand_${y}`), orta = B(`middle_01_${y}`);
      const uyluk = B(`thigh_${y}`), diz = B(`calf_${y}`);
      if (!ust || !alt || !uc || !uyluk || !diz) continue;
      const a = yerel(uyluk), b = yerel(diz), sx = Math.sign(a.x) || (y === 'l' ? 1 : -1);
      const h = a.clone().lerp(b, 0.66); h.y += 0.085; h.x += sx * 0.015;
      ikiKemikIK(ust, alt, uc, dunya(h.x, h.y, h.z), eksen(sx * 0.7, -0.15, -0.7));
      if (orta) yonelt(uc, orta, dunya(h.x + sx * 0.01, h.y - 0.03, h.z + 0.12));
    }
    for (const [b, q] of gevsekEl(kemik, k.klipler, 0.55)) b.quaternion.copy(q);
    model.updateMatrixWorld(true);
    temel = new Map(Object.values(kemik).map((b) => [b, b.quaternion.clone()]));
  }
  function yerlestirGovde() {
    // bütün ağlar: MakeHuman'da 'govde' yalnız açıktaki deri (kollar, boyun); kalça ve uyluk 'giysi' ağında
    const { arka, kalca } = oturusOlcu(koseDizisi(model, grup), oturakUst, oturakEn, oturakUst + 0.05, oturakUst + 0.6);
    if (Number.isFinite(kalca)) model.position.y += oturakUst + 0.008 - kalca;
    if (Number.isFinite(arka)) model.position.z += -oturakEn / 2 + 0.035 - arka;
    model.updateMatrixWorld(true);
  }

  // her kare: baş ve boyun bakılan noktaya (sınırlı), konuşurken baş sallama
  function guncelle(dt, bak, seviye = 0) {
    if (!grup.visible || !tur) return;
    t += dt;
    if (tur === 'cizim') { cizim.animasyon(dt, { oturuyor: true }); return; }
    const bas = B('head'), boyun = B('neck_01');
    if (!bas || !temel) return;
    for (const b of [boyun, bas]) if (b) b.quaternion.copy(temel.get(b));
    model.updateMatrixWorld(true);
    let yaw = 0, egim = 0;
    if (bak) {
      const h = grup.worldToLocal(dunyaKonum(bas, _v)), hedef = grup.worldToLocal(_w.copy(bak));
      const dx = hedef.x - h.x, dy = hedef.y - h.y, dz = hedef.z - h.z;
      yaw = Math.max(-1.0, Math.min(1.0, Math.atan2(dx, dz)));
      egim = Math.max(-0.35, Math.min(0.35, -Math.atan2(dy, Math.hypot(dx, dz))));
    }
    egim += Math.sin(t * 8.5) * 0.05 * seviye + Math.sin(t * 0.7) * 0.015;
    grup.matrixWorld.decompose(_w, _gq, _v);
    const yukari = _ax.set(0, 1, 0).applyQuaternion(_gq).normalize();
    if (boyun) { dunyadaDondur(boyun, _q.setFromAxisAngle(yukari, yaw * 0.45)); model.updateMatrixWorld(true); }
    dunyadaDondur(bas, _q.setFromAxisAngle(yukari, yaw * 0.55));
    const yan = _ax.set(Math.cos(yaw), 0, -Math.sin(yaw)).applyQuaternion(_gq).normalize();
    dunyadaDondur(bas, _q.setFromAxisAngle(yan, egim));
  }

  return {
    grup, hazirla, guncelle,
    get tur() { return tur; },
    goster(a) { grup.visible = !!a; },
    // baş konumu (kamera çekimleri için), dünya
    basKonum(v = new THREE.Vector3()) {
      const b = B('head');
      if (b) return dunyaKonum(b, v).add(_w.set(0, 0.06, 0));
      return grup.localToWorld(v.set(0, oturakUst + 0.78, -0.05));
    },
  };
}
