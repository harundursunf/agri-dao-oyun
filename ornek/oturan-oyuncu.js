// Sandalyede oturan oyuncu (konuşmalarda). Seçili GLB karakterin (glb-karakter.js) bir kopyası bekleme duruşundan oturtulur:
// kalça oturak tahtasının üstüne (iskeletli köşelerden ölçülür), ayaklar IK ile yere, eller dizlerin üstüne; baş her karede
// bakılan noktaya döner, konuşurken hafifçe sallanır. Seçim 'cizim' ise ya da GLB yüklenemezse çizim oyuncu (oyuncu-karakter.js)
// kendi oturuş duruşuyla kullanılır.
//   const o = oturanOyuncuKur({ oturakUst, mobil }); sandalye.add(o.grup);   // sandalye yereli: +z ön, oturak (0, oturakUst, 0)
//   await o.hazirla();  o.goster(true);  o.guncelle(dt, bakisDunya, seviye)
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { glbKopya, secimDurumu } from './glb-karakter.js';
import { oyuncuKarakteriOlustur } from './oyuncu-karakter.js';
import { dunyaKonum, dunyadaDondur, ikiKemikIK, yonelt } from './iskelet-ik.js';
import { canliKur, konusanYuzKur } from './oturan-canli.js';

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

// GLB karakter: kalça eklemi oturağın hemen üstüne, sırt arkalığın önüne. Sırt yalnız gövde kemiklerine bağlı köşelerden
// ölçülür (oturusOlcu dirseği sırt, pantolonun sarkmasını oturak teması sayabiliyor: Tripo modelleri 6–20 cm yukarıda duruyordu).
// Deneme: araclar/oturus-dene.mjs
const KALCA_UST = 0.09;
function sirtOlc(model, ust, y0, y1) {
  const ters = new THREE.Matrix4().copy(ust.matrixWorld).invert(), z = [];
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { position, skinIndex, skinWeight } = o.geometry.attributes, govde = o.skeleton.bones.map((b) => /^(pelvis|spine_)/.test(b.name));
    for (let i = 0; i < position.count; i += 2) {
      let w = 0; for (let k = 0; k < 4; k++) if (govde[skinIndex.getComponent(i, k)]) w += skinWeight.getComponent(i, k);
      if (w < 0.9) continue;
      o.getVertexPosition(i, _v).applyMatrix4(o.matrixWorld).applyMatrix4(ters);
      if (_v.y > y0 && _v.y < y1) z.push(_v.z);
    }
  });
  return z.length ? Math.min(...z) : Infinity;
}
// ayakkabı tabanı (ust yerelinde): en alt yükseklik ve topuktan ayak ucuna eğim açısı (+: ayak ucu yukarıda)
function tabanOlc(model, ust) {
  const ters = new THREE.Matrix4().copy(ust.matrixWorld).invert(), P = [];
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const { position, skinIndex, skinWeight } = o.geometry.attributes, ayak = o.skeleton.bones.map((b) => /^(foot|ball)_/.test(b.name));
    for (let i = 0; i < position.count; i++) {
      let w = 0; for (let k = 0; k < 4; k++) if (ayak[skinIndex.getComponent(i, k)]) w += skinWeight.getComponent(i, k);
      if (w > 0.6) { o.getVertexPosition(i, _v).applyMatrix4(o.matrixWorld).applyMatrix4(ters); P.push([_v.y, _v.z]); }
    }
  });
  if (!P.length) return null;
  const alt = P.reduce((m, p) => Math.min(m, p[0]), Infinity), T = P.filter((p) => p[0] < alt + 0.06); // paça ve bilek ölçüyü şaşırtmasın
  let z0 = Infinity, z1 = -Infinity; for (const [, z] of T) { z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  const dilim = (a, b) => { let en = [Infinity, 0]; for (const p of T) { const t = (p[1] - z0) / (z1 - z0 || 1); if (t >= a && t <= b && p[0] < en[0]) en = p; } return en; };
  const topuk = dilim(0, 0.25), uc = dilim(0.65, 0.85);
  return { y: alt, aci: Number.isFinite(topuk[0] + uc[0]) ? Math.atan2(uc[0] - topuk[0], Math.max(0.08, uc[1] - topuk[1])) : 0 };
}
// Oturak tahtasının içine giren kumaş tahtanın üstüne yatırılır (kalça ve uyluk bu karakterde hiç kıpırdamaz, bir kez yeter);
// ön kenarın önünde yumuşakça bırakılır. Yalnız konum dizisi yenilenir, öbürleri ortak kalır: aynı GLB'nin başka kopyası değişmez.
function oturagaYatir(model, ust, oturakUst, oturakEn) {
  const ters = new THREE.Matrix4().copy(ust.matrixWorld).invert(), don = new THREE.Matrix4(), t = new THREE.Matrix4(), p = new THREE.Vector3(), yari = oturakEn / 2;
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    const g = o.geometry.attributes, kalca = o.skeleton.bones.map((b) => /^(pelvis|thigh_)/.test(b.name));
    let yeni = null;
    for (let i = 0; i < g.position.count; i++) {
      let w = 0; for (let k = 0; k < 4; k++) if (kalca[g.skinIndex.getComponent(i, k)]) w += g.skinWeight.getComponent(i, k);
      if (w < 0.5) continue;
      p.fromBufferAttribute(g.position, i); o.applyBoneTransform(i, _v.copy(p)); _v.applyMatrix4(o.matrixWorld).applyMatrix4(ters);
      const disari = Math.max(0, _v.z - yari, Math.abs(_v.x) - yari, -yari - _v.z), alt = oturakUst + 0.003 - disari * 1.6;
      if (disari > 0.12 || _v.y >= alt) continue;
      // köşenin deri matrisi: temel vektörlerden
      const s0 = o.applyBoneTransform(i, new THREE.Vector3(0, 0, 0)), e = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => o.applyBoneTransform(i, new THREE.Vector3(...v)).sub(s0));
      don.makeBasis(...e).setPosition(s0); t.multiplyMatrices(ters, o.matrixWorld).multiply(don).invert();
      _v.y = alt; _v.applyMatrix4(t);
      if (!yeni) { yeni = new Float32Array(g.position.count * 3); for (let k = 0; k < g.position.count; k++) { yeni[k * 3] = g.position.getX(k); yeni[k * 3 + 1] = g.position.getY(k); yeni[k * 3 + 2] = g.position.getZ(k); } }
      _v.toArray(yeni, i * 3);
    }
    if (!yeni) return;
    const y = new THREE.BufferGeometry(); y.name = o.geometry.name; y.setIndex(o.geometry.index);
    for (const [ad, a] of Object.entries(g)) y.setAttribute(ad, ad === 'position' ? new THREE.BufferAttribute(yeni, 3) : a);
    for (const b of o.geometry.groups) y.addGroup(b.start, b.count, b.materialIndex);
    o.geometry = y;
  });
}

// karakter: oyuncunun seçimi yerine belli bir GLB (ör. 'apo'); cizimYok: GLB yüklenemezse çizim oyuncuya düşmez (tur null kalır);
// canli: kayıtlı oturma/konuşma hareketleri ve ağız (oturan-canli.js; yüklenemezse kıpırtısız oturuş sürer)
// aksesuar({ THREE, model, bas, mobil }): GLB kopyası dinlenme duruşunda, sandalyeye oturtulmadan önce çağrılır (kasket, bıyık…)
export function oturanOyuncuKur({ oturakUst = 0.45, oturakEn = 0.42, mobil = AYAR.mobil, karakter = null, cizimYok = false, aksesuar = null, canli = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'oturan_oyuncu'; grup.visible = false;
  let tur = null, model = null, kemik = null, temel = null, cizim = null, soz = null, t = 0;
  let can = null, oyuncuYuz = null, bakYaw = 0, bakEgim = 0; // canlı karakter: hareket motoru, yumuşak bakış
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
          if (!canli) oyuncuYuz = konusanYuzKur(model, kemik, temel);
          if (canli) canliKur({ model, grup, kemik, temel }).then((c) => { can = grup.userData.canli = c; }).catch((e) => console.warn('[oturan oyuncu] hareketler yok, kıpırtısız oturuyor:', e?.message ?? e));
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
    // parmakların düz hâli (modelin dinlenme duruşu): eller uyluğa yatınca parmaklar bekleme duruşunun kıvrımından buna doğru açılır
    const duzParmak = new Map();
    for (const [ad, b] of Object.entries(kemik)) if (/^(index|middle|ring|pinky|thumb)_0[123]_[lr]$/.test(ad)) duzParmak.set(b, b.quaternion.clone());
    // ayak kemiğinin eğimi ayakta dururken: otururken de bundan başlanır, sonra taban ölçülüp düzlenir
    model.updateMatrixWorld(true);
    const ayakEgim = {};
    for (const y of ['l', 'r']) if (B(`foot_${y}`) && B(`ball_${y}`)) { const a = yerel(B(`foot_${y}`)), b = yerel(B(`ball_${y}`)); ayakEgim[y] = (b.y - a.y) / (Math.hypot(b.x - a.x, b.z - a.z) || 1); }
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
    let ayakY = 0.09; // bileğin yüksekliği; taban yere değecek biçimde düzeltilir (ayakkabı kalınlığı modele göre değişir)
    const bacaklar = () => {
      for (const y of ['l', 'r']) {
        const ust = B(`thigh_${y}`), alt = B(`calf_${y}`), uc = B(`foot_${y}`), parmak = B(`ball_${y}`);
        if (!ust || !alt || !uc) continue;
        const u = yerel(ust), uyluk = u.distanceTo(yerel(alt));
        ikiKemikIK(ust, alt, uc, dunya(u.x * 1.25, ayakY, u.z + uyluk * 1.06), eksen(0, 0.8, 0.6)); // ayak dizin biraz önünde: diz kalçadan çok yükselmez
        if (parmak) yonelt(uc, parmak, dunyaKonum(uc).add(eksen(0, ayakEgim[y] ?? -0.22, 1).multiplyScalar(0.12)));
      }
      model.updateMatrixWorld(true);
    };
    bacaklar();
    // gövde ağının köşelerine göre oturağa oturt, bacakları yeniden yere indir
    yerlestirGovde(); bacaklar(); yerlestirGovde(); bacaklar();
    // taban yere düz bassın: önce eğim, sonra yükseklik
    let taban = tabanOlc(model, grup);
    if (taban) {
      for (const y in ayakEgim) ayakEgim[y] = Math.tan(Math.atan(ayakEgim[y]) - Math.max(-0.35, Math.min(0.35, taban.aci)));
      bacaklar(); taban = tabanOlc(model, grup);
      ayakY += Math.max(-0.06, Math.min(0.08, 0.002 - taban.y)); bacaklar();
    }
    oturagaYatir(model, grup, oturakUst, oturakEn);
    // eller: avuç uyluğun üstüne yatık; bilek düz, parmaklar dize doğru ve hafif içe, gevşek. Bilek uyluk yüzeyinin ~3 cm üstünde:
    // yüzey ağdan ölçülür (kollar henüz aşağıda, uyluğun üstünde kol köşesi yok), el uyluğa gömülmez, havada da kalmaz.
    const P = koseDizisi(model, grup);
    // uyluğun üst yüzeyi: kemik ekseninin hemen üstündeki dilimde (gövde ve kollar daha yukarıda kalır) en yüksek köşe
    const yuzeyY = (x, z, kemikY) => {
      let en = -Infinity;
      for (let i = 0; i < P.length; i += 3) {
        const py = P[i + 1];
        if (Math.abs(P[i] - x) < 0.055 && Math.abs(P[i + 2] - z) < 0.03 && py > kemikY && py < kemikY + 0.16 && py > en) en = py;
      }
      return en;
    };
    grup.matrixWorld.decompose(_w, _gq, _v);
    const dunyaYon = (v) => v.applyQuaternion(_gq).normalize();
    const kalinlik = {}; // uyluk üst yüzeyi − kemik ekseni (m), taraf başına
    for (const y of ['l', 'r']) {
      const uyluk = B(`thigh_${y}`), diz = B(`calf_${y}`); if (!uyluk || !diz) continue;
      const a = yerel(uyluk), b = yerel(diz), m = a.clone().lerp(b, 0.5), sx = Math.sign(a.x) || (y === 'l' ? 1 : -1);
      const k = yuzeyY(m.x + sx * 0.012, m.z, m.y) - m.y; if (Number.isFinite(k) && k > 0.05 && k < 0.15) kalinlik[y] = k;
    }
    for (const y of ['l', 'r']) {
      const ust = B(`upperarm_${y}`), alt = B(`lowerarm_${y}`), uc = B(`hand_${y}`), orta = B(`middle_01_${y}`);
      const isaret = B(`index_01_${y}`), serce = B(`pinky_01_${y}`);
      const uyluk = B(`thigh_${y}`), diz = B(`calf_${y}`);
      if (!ust || !alt || !uc || !uyluk || !diz) continue;
      const a = yerel(uyluk), b = yerel(diz), sx = Math.sign(a.x) || (y === 'l' ? 1 : -1);
      const h = a.clone().lerp(b, 0.36); h.x += sx * 0.012; // bilek uyluğun ortasından geride: avuç ve parmaklar düz kısımda (diz kapağından sarkmaz)
      const kal = kalinlik[y] ?? kalinlik[y === 'l' ? 'r' : 'l'] ?? 0.11;
      const yuz = h.y + kal, yuzDiz = a.clone().lerp(b, 0.75).y + kal * 0.95; // parmak uçlarının altı (uyluğun önü biraz incelir)
      h.y = yuz + 0.045; // bilek uyluğun 4,5 cm üstünde: avuç ve parmaklar yüzeyde, içine girmez
      ikiKemikIK(ust, alt, uc, dunya(h.x, h.y, h.z), eksen(sx * 0.8, -0.1, -0.6)); // dirsek dışa ve geriye
      if (orta && isaret && serce) {
        // istenen yönler (oturan yereli): parmaklar uyluk boyunca dize, ~11° içe, uyluğun eğimini izleyip biraz aşağı; başparmak içe
        const ileri = new THREE.Vector3(b.x - a.x, 0, b.z - a.z).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -sx * 0.19);
        const L = Math.hypot(b.x - a.x, b.z - a.z) * 0.39 || 0.16;
        const egim = (yuzDiz - yuz) / L;
        const F = dunyaYon(ileri.clone().add(new THREE.Vector3(0, egim + 0.1, 0)).normalize()); // uyluğun eğiminden biraz yukarı: parmak uçları bacağa batmaz
        const ice = dunyaYon(new THREE.Vector3(0, 1, 0).cross(ileri).multiplyScalar(sx > 0 ? 1 : -1)); // başparmak yanı: orta hatta doğru
        if (ice.dot(dunyaYon(new THREE.Vector3(-sx, 0, 0))) < 0) ice.negate();
        const Lw = ice.sub(F.clone().multiplyScalar(ice.dot(F))).normalize();
        // elin kendi eksenleri (kemik yereli): orta parmağa, işaret–serçe yönü (başparmak yanı)
        uc.updateMatrixWorld(true);
        const tersEl = new THREE.Matrix4().copy(uc.matrixWorld).invert();
        const yer = (k) => dunyaKonum(k, new THREE.Vector3()).applyMatrix4(tersEl);
        const fL = yer(orta).normalize(), lL0 = yer(isaret).sub(yer(serce));
        const lL = lL0.sub(fL.clone().multiplyScalar(lL0.dot(fL))).normalize();
        const Ml = new THREE.Matrix4().makeBasis(fL, lL, fL.clone().cross(lL));
        const Mw = new THREE.Matrix4().makeBasis(F, Lw, F.clone().cross(Lw));
        const qDunya = new THREE.Quaternion().setFromRotationMatrix(Mw.multiply(Ml.transpose()));
        uc.parent.updateMatrixWorld(true);
        const qUst = new THREE.Quaternion(); uc.parent.matrixWorld.decompose(_w, qUst, _v);
        // dünya dönüşü = üst · yerel → yerel = üst⁻¹ · (istenen eksenler, elin dünya ölçeği korunur)
        const qSimdi = new THREE.Quaternion(); uc.matrixWorld.decompose(_w, qSimdi, _v);
        uc.quaternion.premultiply(qUst.clone().invert().multiply(qDunya).multiply(qSimdi.clone().invert()).multiply(qUst)).normalize();
        uc.updateMatrixWorld(true);
      }
    }
    // parmaklar: bekleme kıvrımından düze doğru (avuç uyluğa yatık; yumruk ya da pençe değil), başparmak daha az açılır
    for (const [b, q] of duzParmak) b.quaternion.slerp(q, /^thumb/.test(b.name) ? 0.4 : 0.85);
    model.updateMatrixWorld(true);
    temel = new Map(Object.values(kemik).map((b) => [b, b.quaternion.clone()]));
  }
  function yerlestirGovde() {
    const y = (o) => grup.worldToLocal(dunyaKonum(o, new THREE.Vector3())).y;
    model.position.y += oturakUst + KALCA_UST - (y(B('thigh_l')) + y(B('thigh_r'))) / 2;
    model.updateMatrixWorld(true);
    const arka = sirtOlc(model, grup, oturakUst + 0.05, oturakUst + 0.6);
    if (Number.isFinite(arka)) model.position.z += -oturakEn / 2 + (canli ? 0.05 : 0.04) - arka; // canlı karakter arkaya da yaslanır: pay
    model.updateMatrixWorld(true);
  }

  // her kare: baş ve boyun bakılan noktaya (sınırlı), konuşurken baş sallama
  // durum (yalnız canlı): { konusuyor, kalan (sn), dinliyor, sohbet }
  function guncelle(dt, bak, seviye = 0, durum = null) {
    if (!grup.visible || !tur) return;
    t += dt;
    if (tur === 'cizim') { cizim.animasyon(dt, { oturuyor: true }); return; }
    const bas = B('head'), boyun = B('neck_01');
    if (!bas || !temel) return;
    oyuncuYuz?.(dt, seviye, durum?.dinliyor ?? false, true, durum?.dudak);
    if (can) can.guncelle(dt, { ...durum, seviye }); else for (const b of [boyun, bas]) if (b) b.quaternion.copy(temel.get(b));
    model.updateMatrixWorld(true);
    let yaw = 0, egim = 0;
    if (bak) {
      const h = grup.worldToLocal(dunyaKonum(bas, _v)), hedef = grup.worldToLocal(_w.copy(bak));
      const dx = hedef.x - h.x, dy = hedef.y - h.y, dz = hedef.z - h.z;
      yaw = Math.max(-1.0, Math.min(1.0, Math.atan2(dx, dz)));
      egim = Math.max(-0.35, Math.min(0.35, -Math.atan2(dy, Math.hypot(dx, dz))));
    }
    if (can) { // baş bir anda dönmez; sallanma kayıtlardan gelir, sesle yalnız hafif bir vurgu
      const h = Math.min(1, dt * 5); if (can.yuzeEl) yaw *= 0.25;
      yaw = bakYaw += (yaw - bakYaw) * h; egim = bakEgim += (egim - bakEgim) * h;
      egim += Math.sin(t * 6.5) * 0.02 * seviye;
    } else egim += Math.sin(t * 8.5) * 0.05 * seviye + Math.sin(t * 0.7) * 0.015;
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
    get canli() { return can; },
    goster(a) { grup.visible = !!a; },
    // baş konumu (kamera çekimleri için), dünya
    basKonum(v = new THREE.Vector3()) {
      const b = B('head');
      if (b) return dunyaKonum(b, v).add(_w.set(0, 0.06, 0));
      return grup.localToWorld(v.set(0, oturakUst + 0.78, -0.05));
    },
  };
}
