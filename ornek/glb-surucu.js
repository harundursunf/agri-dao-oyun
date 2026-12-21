// Araç içindeki sürücü: seçilen GLB oyuncu karakteri (glb-karakter.js) koltukta oturur, elleri direksiyonu saat 9 ve 3'te
// kavrar (direksiyon dönünce eller de döner; arac-ic.js'teki gibi en çok ~35°), ayakları pedallarda. Seçim 'cizim' ise ya
// da model henüz yüklenmediyse çizim sürücü (arac-ic.js) görünür; yüklenince çizim parçaları gizlenir.
//   glbSurucuKur({ grup, goz: [ex, ey, ez], yTaban, elKok, R, cizimParcalari, cizimKafa, mobil }) → { guncelle(), icGorunum(acik) }
//   guncelle(): arac-ic.js kollariGuncelle her karede çağırır (direksiyon açısı elKok'ta). Ellerin IK'sı burada.
//   icGorunum(true): kabin kamerası; baş kemik ölçeğiyle, saç/göz/kirpik ağları görünürlükle gizlenir ve kabin gözünün
//     çevresinde (KESME küresi, 1,2 m) yalnız kollar ve eller çizilir: ense, gövde ve bacaklar (dizler) görünmez; kollar
//     omzun dibinde, görüş alanı dışında kesilir (glb-karakter.js kolTut).
//   Araç sürülmüyorsa (guncelle gelmeden 8 kare çizilirse: oyuncu indi, park etmiş araç) sürücü gizlenir, araç boş görünür.
// Araç yerel ekseni: +Z ileri (sürücünün baktığı yön), +Y yukarı. Model de +Z'ye bakar.
import * as THREE from './lib/three.module.js';
import { glbKopya, gevsekEl, secimDurumu, KESME } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, yonelt, ikiKemikIK } from './iskelet-ik.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _ax = new THREE.Vector3();
const _p = new THREE.Vector3(), _gq = new THREE.Quaternion(), _s = new THREE.Vector3();
// bilek hedefi simidin saat 9/3 noktasına göre (elKok yerelinde: dışa, yukarı, sürücüye doğru, m)
const BILEK = [0.075, -0.03, 0.075];

// Araç kurulurken: sürücü GLB karakter mi olacak (çizim seçili değilse)
export const glbSurucuSecili = () => secimDurumu.kod !== 'cizim';

export function glbSurucuKur({ grup, goz, yTaban, elKok, R, simit = null, cizimParcalari = [], cizimKafa = null, cizimGovde = null, mobil = false }) {
  const [ex, ey, ez] = goz;
  let durum = 'bos'; // bos | yukleniyor | hazir | hata
  let kod = null, model = null, kemik = null, oturus = null, kolZincir = [], bas = null, icte = false, basAglar = [];

  function cizimGoster(a) { for (const m of cizimParcalari) if (m) m.visible = a; if (cizimKafa) cizimKafa.visible = a && !icte; if (cizimGovde) cizimGovde.visible = a && !icte; }

  async function yukle(ad) {
    durum = 'yukleniyor'; kod = ad;
    try {
      const k = await glbKopya(ad, { mobil, golge: false }); // kabin içinde gölge düşürmesi gereksiz
      if (kod !== ad) return;
      model = k.model; kemik = k.kemik;
      model.visible = false;
      model.traverse((o) => {
        if (!o.isMesh) return;
        if (/^kirpikler$/i.test(o.name)) o.visible = false; // camın ardından seçilmez: bir çizim çağrısı az
        else if (/^(sac|gozler)$/i.test(o.name)) basAglar.push(o); // kabinde gizlenir
      });
      // araç sürülmüyorsa (oyuncu indi, park etmiş araç) sürücü görünmez: guncelle gelmeden 8 kare çizilirse gizlenir
      const izci = model.getObjectByName('govde') ?? model.getObjectByProperty('isMesh', true); // kabinde de görünen ağ
      if (izci) {
        const onceki = izci.onBeforeRender;
        // süreye değil kare sayısına bakılır: tek bir uzun kare (gölgelendirici derleme) sürücüyü gizlemesin
        izci.onBeforeRender = function (...a) { onceki.apply(this, a); if (++guncellemesizKare > 8 && model) model.visible = false; };
      }
      grup.add(model);
      kur(k);
      durum = 'hazir';
      guncelle();
    } catch (e) {
      console.warn('[sürücü] GLB yüklenemedi, çizim sürücü kalıyor:', e?.message ?? e);
      durum = 'hata';
    }
  }

  // Oturuş: dinlenme duruşundan gövde arkaya yaslanır, baş öne döner, ölçek kabine göre, göz noktası kabin gözüne
  // oturtulur, bacaklar IK ile pedallara uzanır, eller gevşek yumruk. Sonuç saklanır (oturus); her karede yalnız kollar
  // bu duruştan yeniden çözülür.
  function kur(k) {
    const B = (a) => kemik[a];
    // Üst zincirle birlikte taze dünya matrisleri: araç bu karede yer değiştirdiyse (garajdan seçilip oyuncunun yanına
    // getirildi, ışınlandı) matrixWorld henüz eski konumdadır; dunyaKonum üst zinciri tazeler, bas.localToWorld tazelemez.
    // Karışınca sürücü aradaki uzaklık kadar (yüzlerce metre) öteye oturuyordu: kabinde kollar ve eller görünmüyordu.
    grup.updateWorldMatrix(true, true);
    const yerel = (o, v = new THREE.Vector3()) => grup.worldToLocal(dunyaKonum(o, v));
    const dunya = (x, y, z, v = new THREE.Vector3()) => grup.localToWorld(v.set(x, y, z));
    grup.matrixWorld.decompose(_p, _gq, _s);
    const eksen = (x, y, z) => _ax.set(x, y, z).applyQuaternion(_gq).normalize();

    // göz noktası: göz ağının dinlenmedeki merkezi, baş kemiğine göre
    const gozAg = []; model.traverse((o) => { if (o.isMesh && /goz/i.test(o.name)) gozAg.push(o); });
    model.updateMatrixWorld(true);
    const kutu = new THREE.Box3();
    // iskeletli ağın sınır kutusu iskelet uygulanarak hesaplanır (geometri nicemlenmiş olabilir: ham kutu yanıltır)
    for (const g of gozAg) { if (g.isSkinnedMesh) g.computeBoundingBox(); else g.geometry.computeBoundingBox(); kutu.union((g.isSkinnedMesh ? g.boundingBox : g.geometry.boundingBox).clone().applyMatrix4(g.matrixWorld)); }
    bas = B('head');
    // göz ağı yoksa (tek ağlı model, ör. Ana Karakter): göz baş ekleminin ~4 cm üstünde, ~9 cm önünde. eksen() birim vektör
    // verir; önceden eksen(0, 0.09, 0.09) 70 cm yukarı ve ileri gidiyordu, sürücü koltuğa yarım metre gömülüyordu
    const gozYerel = bas.worldToLocal(kutu.isEmpty() ? dunyaKonum(bas).add(eksen(0, 0.04, 0.09).multiplyScalar(Math.hypot(0.04, 0.09))) : kutu.getCenter(new THREE.Vector3()));

    // gövde: kalçadan ~14° arkaya, boyun ve baş toplam ~16° öne (bakış yatay kalsın)
    const yaslan = 0.24;
    if (B('spine_01')) dunyadaDondur(B('spine_01'), _q.setFromAxisAngle(eksen(1, 0, 0), -yaslan));
    if (B('neck_01')) dunyadaDondur(B('neck_01'), _q.setFromAxisAngle(eksen(1, 0, 0), yaslan * 0.6));
    if (B('head')) dunyadaDondur(B('head'), _q.setFromAxisAngle(eksen(1, 0, 0), yaslan * 0.45));
    model.updateMatrixWorld(true);

    // ölçek: kalça koltuğa (zemin + 0,17 m, minder çöker) otururken göz kabin gözünde olsun; 0,8–1
    const gozN = () => grup.worldToLocal(bas.localToWorld(_v.copy(gozYerel)));
    const kalca = () => yerel(B('pelvis'));
    const govdeBoy = gozN().y - kalca().y;
    const olcek = Math.min(1, Math.max(0.8, (ey - (yTaban + 0.17)) / Math.max(0.3, govdeBoy)));
    model.scale.multiplyScalar(olcek);
    model.updateMatrixWorld(true);
    const g = gozN();
    model.position.x += ex - g.x; model.position.y += ey - g.y; model.position.z += ez - g.z;
    model.updateMatrixWorld(true);

    // direksiyon gözden ~0,6 m ileride (oyunun kabinleri çizim sürücüye göre): kollar yetişsin diye gövde öne alınır
    // (en çok 0,38 m). Kabin kamerasında baş gizli ve kameranın çevresi kesilir (KESME); dışarıdan sürücü biraz önde oturur.
    {
      elKok.updateWorldMatrix(true, true);
      let one = 0;
      for (const y of ['l', 'r']) {
        const ust = B(`upperarm_${y}`), alt = B(`lowerarm_${y}`), uc = B(`hand_${y}`);
        if (!ust || !alt || !uc) continue;
        const o = yerel(ust), L = (o.distanceTo(yerel(alt)) + yerel(alt).distanceTo(yerel(uc))) * 0.92;
        const sx = Math.sign(o.x - ex) || 1, sg = sx > 0 ? -1 : 1;
        const h = grup.worldToLocal(_v.set(sg * R + sg * BILEK[0], BILEK[1], BILEK[2]).applyMatrix4(elKok.matrixWorld)); // kollar()'daki bilek hedefi
        const yan = (h.x - o.x) ** 2 + (h.y - o.y) ** 2;
        one = Math.max(one, (h.z - o.z) - Math.sqrt(Math.max(0, L * L - yan)));
      }
      model.position.z += Math.min(0.38, Math.max(0, one));
      model.updateMatrixWorld(true);
    }

    // bacaklar: ayak bileği pedal hizasında (taban + bilek yüksekliği), diz yukarı-ileri bükülür. Kabin kamerasında bacaklar
    // görünür: diz direksiyon simidinin alt kenarının altında kalmalı (yoksa simit dizin içinden geçiyordu, kullanıcı gördü).
    // Kalmıyorsa bacak biraz daha uzatılır (ayak öne, en çok ~24 cm) ve dizler hafifçe açılır
    const kc = kalca();
    const bacakKur = (ek) => {
      for (const y of ['l', 'r']) {
        const ust = B(`thigh_${y}`), alt = B(`calf_${y}`), uc = B(`foot_${y}`), parmak = B(`ball_${y}`);
        if (!ust || !alt || !uc) continue;
        const u = yerel(ust), boy = u.distanceTo(yerel(alt)) + yerel(alt).distanceTo(yerel(uc));
        const by = yTaban + 0.11 * olcek, dy = u.y - by;
        const ileri = Math.sqrt(Math.max(0.04, (boy * Math.min(0.97, 0.86 + ek)) ** 2 - dy * dy));
        const bx = kc.x + (u.x - kc.x) * (1.15 + ek * 1.5);
        ikiKemikIK(ust, alt, uc, dunya(bx, by, Math.min(u.z + ileri, ez + 0.72 + ek * 2.2)), eksen(0, 1, 0.35));
        if (parmak) yonelt(uc, parmak, dunyaKonum(uc).add(eksen(0, -0.5, 1).multiplyScalar(0.12)));
      }
      model.updateMatrixWorld(true);
    };
    elKok.updateWorldMatrix(true, true);
    const dizUst = () => { // iki diz ekleminden yüksekte olanı, simidin düzleminde (elKok yereli, +y yukarı)
      let m = -Infinity;
      for (const y of ['l', 'r']) { const d = B(`calf_${y}`); if (d) m = Math.max(m, elKok.worldToLocal(dunyaKonum(d, _v)).y); }
      return m;
    };
    const dizSiniri = -R - 0.085; // simidin en alt noktası −R'den yukarıda (düz tabanda −0,84R); diz kalınlığı + boşluk
    let bacakEk = 0;
    bacakKur(0);
    while (dizUst() > dizSiniri && bacakEk < 0.11) { bacakEk += 0.01; bacakKur(bacakEk); }
    if (typeof window !== 'undefined') window.__surucuDiz = { ek: bacakEk, diz: +dizUst().toFixed(3), sinir: +dizSiniri.toFixed(3) }; // deneme
    // eller: gevşek yumruk (direksiyonu kavrar)
    for (const [b, q] of gevsekEl(kemik, k.klipler, 1)) b.quaternion.copy(q); // tam kavrama (başparmak yarım)
    model.updateMatrixWorld(true);

    const tum = Object.values(kemik);
    oturus = new Map(tum.map((b) => [b, b.quaternion.clone()]));
    kolZincir = ['l', 'r'].map((y) => ({
      y, ust: B(`upperarm_${y}`), alt: B(`lowerarm_${y}`), uc: B(`hand_${y}`), orta: B(`middle_01_${y}`), kol: B(`clavicle_${y}`),
    })).filter((z) => z.ust && z.alt && z.uc);
    for (const z of kolZincir) z.sx = Math.sign(yerel(z.ust).x - ex) || (z.y === 'l' ? 1 : -1); // sürücünün o yanı
  }

  // her kare: kollar oturuş duruşuna döner, bilekler direksiyondaki tutma noktalarına IK ile gider
  const _t = new THREE.Vector3(), _k = new THREE.Vector3(), _m = new THREE.Matrix4();
  function kollar() {
    for (const z of kolZincir) for (const b of [z.kol, z.ust, z.alt, z.uc]) {
      if (!b) continue;
      const q = oturus.get(b); if (q) b.quaternion.copy(q);
    }
    // araç bu karede ilerledi ama dünya matrisleri çizimde tazelenir: hedef (direksiyon) ve kemikler aynı karede olsun
    // (yoksa eller bir karelik yol kadar, 45 km/sa'te ~20 cm, direksiyonun gerisinde kalır)
    grup.updateWorldMatrix(true, false);
    model.updateMatrixWorld(true);
    grup.matrixWorld.decompose(_p, _gq, _s);
    elKok.updateWorldMatrix(true, true);
    for (const z of kolZincir) {
      // tutma noktası: simidin saat 9 (sürücünün solu) ya da 3'ü; elKok yerelinde -X sürücünün solu (arac-ic.js)
      const s = z.sx > 0 ? -1 : 1;
      // simit daire değilse (düz tabanlı spor direksiyon: simit.userData.yaricap(açı)), el simidin o açıdaki kenarını tutar;
      // açı simidin kendi ekseninde: elKok direksiyonu en çok ~35° izler, simit daha çok döner
      const yf = simit?.userData?.yaricap;
      const hx = s * (yf ? yf((s > 0 ? 0 : Math.PI) + elKok.rotation.z - simit.rotation.z) : R);
      _m.copy(elKok.matrixWorld);
      // bilek simidin dışında ve sürücü tarafında; avuç simidin üstünde, parmaklar simidi önden sarar (orta parmak ileri ve
      // biraz içe bakar). Önceden bilek simide çok yakındı, parmaklar merkeze uzanıyordu: el direksiyonun kollarını tutar gibiydi
      _t.set(hx + s * BILEK[0], BILEK[1], BILEK[2]).applyMatrix4(_m);
      _k.set(z.sx * 0.9, -1, -0.5).applyQuaternion(_gq); // dirsek aşağı-dışa-geriye
      ikiKemikIK(z.ust, z.alt, z.uc, _t, _k);
      if (z.orta) yonelt(z.uc, z.orta, _w.set(hx + s * 0.01, -0.035, -0.11).applyMatrix4(_m));
    }
  }

  let guncellemesizKare = 0;
  function guncelle() {
    guncellemesizKare = 0;
    const istenen = secimDurumu.kod;
    if (istenen === 'cizim') {
      if (model) model.visible = false;
      cizimGoster(true);
      return;
    }
    if (kod !== istenen && durum !== 'yukleniyor') {
      if (model) { grup.remove(model); model = null; }
      durum = 'bos';
    }
    if (durum === 'bos') { yukle(istenen); }
    if (durum !== 'hazir' || !model) { cizimGoster(true); return; }
    cizimGoster(false);
    model.visible = true;
    kollar();
    basGizle();
  }

  // kabin kamerası başın gerisinde: baş kemiği küçülür (yüz), saç/göz/kirpik ağları gizlenir (boyuna da bağlılar)
  function basGizle() {
    if (bas) bas.scale.setScalar(icte ? 1e-4 : 1);
    for (const m of basAglar) m.visible = !icte;
    // kabinde kameranın çevresi (ense, omuzlar) çizilmez: kesme küresi kabin gözünde (sahibi bu araç)
    if (icte && model?.visible) {
      const g = grup.localToWorld(_w.set(ex, ey, ez));
      KESME.value.set(g.x, g.y, g.z, 1.2); KESME.sahip = grup; // sürücünün bütün gövdesi içinde kalsın: yalnız kollar ve eller
    } else if (KESME.sahip === grup) { KESME.value.w = 0; KESME.sahip = null; }
  }

  function icGorunum(acik) {
    icte = !!acik;
    const cizimde = !(durum === 'hazir' && model?.visible);
    if (cizimKafa) cizimKafa.visible = !icte && cizimde;
    if (cizimGovde) cizimGovde.visible = !icte && cizimde;
    basGizle();
    model?.updateMatrixWorld(true);
  }

  return { guncelle, icGorunum };
}
