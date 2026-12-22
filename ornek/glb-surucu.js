// Araç içindeki sürücü: seçilen GLB oyuncu karakteri (glb-karakter.js) koltukta oturur, elleri direksiyonu saat 9 ve 3'te
// kavrar; dönüş büyüyünce bir el açılıp avucuyla simidi yukarı iterek tur atar, öbürü dize iner (surucu-eller.js), ayakları pedallarda. Seçim 'cizim' ise ya
// da model henüz yüklenmediyse çizim sürücü (arac-ic.js) görünür; yüklenince çizim parçaları gizlenir.
//   glbSurucuKur({ grup, goz: [ex, ey, ez], yTaban, elKok, R, cizimParcalari, cizimKafa, mobil }) → { guncelle(), icGorunum(acik) }
//   guncelle(): arac-ic.js kollariGuncelle her karede çağırır (direksiyon açısı elKok'ta). Ellerin IK'sı burada.
//   icGorunum(true): kabin kamerası; baş kemik ölçeğiyle, saç/göz/kirpik ağları görünürlükle gizlenir ve kabin gözünün
//     çevresinde (KESME küresi, 1,2 m) yalnız kollar, eller ve bacaklar çizilir; omuzlar gözün altına alınır, kollar üst
//     kolda, görüş alanı dışında düz kesilir (omuzTut).
//   Araç sürülmüyorsa (guncelle gelmeden 8 kare çizilirse: oyuncu indi, park etmiş araç) sürücü gizlenir, araç boş görünür.
// Araç yerel ekseni: +Z ileri (sürücünün baktığı yön), +Y yukarı. Model de +Z'ye bakar.
import * as THREE from './lib/three.module.js';
import { glbKopya, gevsekEl, secimDurumu, KESME } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, dunyadaOtele, yonelt, ikiKemikIK } from './iskelet-ik.js';
import { elPlaniKur } from './surucu-eller.js';

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _ax = new THREE.Vector3();
const _p = new THREE.Vector3(), _gq = new THREE.Quaternion(), _s = new THREE.Vector3();
// bilek hedefi simidin saat 9/3 noktasına göre (elKok yerelinde: dışa, yukarı, sürücüye doğru, m)
const BILEK = [0.075, -0.03, 0.075];

// Kabinde yalnız kollar çizilir (KESME); glb-karakter.js'in kolTut özniteliği deri ağırlığına göre keser, aşağı bakınca kolun ucu
// yırtık görünüyordu. Sürücünün kopyasında kesik, üst kola dik düz bir halkadır: omuzdan dirseğe yolun KOL_KES'i kadar aşağıda.
// Öteki öznitelikler ortak kalır (bellek artmaz).
const omuzluGeo = new WeakMap(), KOL_KES = 0.34;
function omuzTut(o) {
  const g = o.geometry, { position: po, skinIndex: si, skinWeight: sw, kolTut } = g.attributes; if (!o.isSkinnedMesh || !si || !sw || !kolTut) return;
  let y = omuzluGeo.get(g);
  if (!y) {
    const kem = o.skeleton.bones, d = new Float32Array(si.count).fill(-2), kol = new Float32Array(si.count), ters = new THREE.Matrix4(), p = new THREE.Vector3();
    const yer = (ad) => { const k = kem.findIndex((b) => b.name === ad); return k < 0 ? null : new THREE.Vector3().setFromMatrixPosition(ters.copy(o.skeleton.boneInverses[k]).invert().premultiply(o.bindMatrixInverse)); };
    for (const yn of ['l', 'r']) {
      const a = yer('upperarm_' + yn), b = yer('lowerarm_' + yn); if (!a || !b) return;
      const tut = kem.map((k) => new RegExp('^(upperarm|lowerarm|hand|(index|middle|ring|pinky|thumb)_0[123])_' + yn + '$').test(k.name)), yon = b.sub(a), boy2 = yon.lengthSq();
      for (let i = 0; i < si.count; i++) {
        let t = 0; for (const e of ['getX', 'getY', 'getZ', 'getW']) if (tut[si[e](i)]) t += sw[e](i);
        kol[i] = Math.max(kol[i], t);
        if (t > 0.3) d[i] = Math.max(-2, Math.min(2, 0.5 + (p.fromBufferAttribute(po, i).sub(a).dot(yon) / boy2 - KOL_KES) * 3, 0.5 + (t - 0.94) * 12));
      }
    }
    // bir köşesi gövdede kalan üçgenler gerilip tel tel görünür: hiç çizilmesin
    const ix = g.index; for (let i = 0; ix && i < ix.count; i += 3) { const k = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (k.some((v) => kol[v] < 0.94) && k.some((v) => d[v] > 0.4)) for (const v of k) d[v] = Math.min(d[v], 0.1); }
    y = new THREE.BufferGeometry(); y.index = g.index; y.groups = g.groups; y.boundingBox = g.boundingBox; y.boundingSphere = g.boundingSphere; y.morphAttributes = g.morphAttributes; y.morphTargetsRelative = g.morphTargetsRelative;
    for (const [ad, a] of Object.entries(g.attributes)) y.setAttribute(ad, ad === 'kolTut' ? new THREE.BufferAttribute(d, 1) : a);
    omuzluGeo.set(g, y); omuzluGeo.set(y, y);
  }
  o.geometry = y;
}

// Araç kurulurken: sürücü GLB karakter mi olacak (çizim seçili değilse)
export const glbSurucuSecili = () => secimDurumu.kod !== 'cizim';

export function glbSurucuKur({ grup, goz, yTaban, elKok, R, simit = null, cizimParcalari = [], cizimKafa = null, cizimGovde = null, mobil = false }) {
  const [ex, ey, ez] = goz;
  let durum = 'bos'; // bos | yukleniyor | hazir | hata
  let kod = null, model = null, kemik = null, ustKemik = [], kolZincir = [], bas = null, icte = false, basAglar = [];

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
        omuzTut(o);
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
  // oturtulur, bacaklar IK ile pedallara uzanır, eller gevşek yumruk. Sonuç saklanır (ustKemik); her karede üst gövde ve kollar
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
    // parmaklar: dinlenme duruşu açık avuç, bekleme klibi yumruk; kollar() her karede arada seçer
    const yumruk = gevsekEl(kemik, k.klipler, 1), acik = new Map([...yumruk.keys()].map((b) => [b, b.quaternion.clone()]));
    ustKemik = Object.entries(kemik).filter(([ad]) => /^(spine_0[23]|neck_01|clavicle_|upperarm_|lowerarm_|hand_)/.test(ad)).map(([, b]) => [b, b.quaternion.clone(), b.position.clone()]);
    omurga = B('spine_03') ?? B('spine_02') ?? null;
    kolZincir = ['l', 'r'].map((y) => ({
      y, ust: B(`upperarm_${y}`), alt: B(`lowerarm_${y}`), uc: B(`hand_${y}`), orta: B(`middle_01_${y}`), kol: B(`clavicle_${y}`),
    })).filter((z) => z.ust && z.alt && z.uc);
    for (const z of kolZincir) {
      z.sx = Math.sign(yerel(z.ust).x - ex) || (z.y === 'l' ? 1 : -1); // sürücünün o yanı
      z.p = new THREE.Vector3(); z.q = new THREE.Quaternion();
      z.parmak = Object.entries(kemik).filter(([ad]) => ad.endsWith('_' + z.y) && yumruk.has(kemik[ad])).map(([ad, b]) => ({ b, acik: acik.get(b), yumruk: yumruk.get(b), bas: ad.startsWith('thumb') }));
      // elin kendi eksenleri (kemik yerelinde): F bilek → orta parmak kökü, S serçe → işaret; avuç F × S yanında (sol el) ya da tersinde
      const w = dunyaKonum(z.uc), F = dunyaKonum(z.orta ?? z.uc).sub(w), S = dunyaKonum(B(`index_01_${z.y}`) ?? z.uc).sub(dunyaKonum(B(`pinky_01_${z.y}`) ?? z.uc));
      z.L = F.length(); F.normalize(); S.addScaledVector(F, -S.dot(F)).normalize(); z.avucYon = z.y === 'l' ? 1 : -1;
      const q = new THREE.Quaternion(); z.uc.matrixWorld.decompose(_v, q, _w);
      z.elTers = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(F, S, F.clone().cross(S))).invert().multiply(q);
      z.la = dunyaKonum(z.ust).distanceTo(dunyaKonum(z.alt)); z.lb = dunyaKonum(z.alt).distanceTo(w);
      // boştaki elin yeri: uyluğun üstü (araç yerelinde), avuç aşağıda, parmaklar ileri ve hafif içe
      const u = yerel(B(`thigh_${z.y}`) ?? z.ust), d = yerel(B(`calf_${z.y}`) ?? z.alt), n = d.clone().sub(u).normalize();
      const Fd = n.clone().add(new THREE.Vector3(-z.sx * 0.35, -0.05, 0)).normalize(), Pd = new THREE.Vector3(0, -1, 0); Pd.addScaledVector(Fd, -Pd.dot(Fd)).normalize();
      z.diz = u.lerp(d, 0.60).addScaledVector(Fd, -z.L * 0.6).addScaledVector(Pd, -(0.085 * olcek + 0.02));
      const Nd = Pd.clone().multiplyScalar(z.avucYon), Sd = Nd.clone().cross(Fd);
      z.dizDonus = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Fd, Sd, Nd)).multiply(z.elTers);
    }
    plan.sifirla(); onceki = 0;
  }

  // her kare: gövde ve kollar oturuş duruşuna döner, el planına (surucu-eller.js) göre bilekler simide ya da dize gider.
  // Simit çerçevesi (dirKok): +X sürücünün sağı, +Y yukarı, +Z sürücüye doğru; direksiyon açısı +Z çevresinde (+ sola).
  const plan = elPlaniKur(), TUP = 0.0185; // simidin yarı kalınlığı (m)
  const _t = new THREE.Vector3(), _k = new THREE.Vector3(), _m = new THREE.Matrix4(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _O = new THREE.Vector3();
  const _r = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Vector3(), _F = new THREE.Vector3(), _P = new THREE.Vector3(), _S = new THREE.Vector3(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
  let onceki = 0, omurga = null;
  // F: bilekten parmak köküne, P: avucun baktığı yön (dik değilse düzeltilir) → el kemiğinin dünya dönüşü
  function elDonus(z, F, P, q) {
    P.addScaledVector(F, -P.dot(F)).normalize(); _S.copy(P).multiplyScalar(z.avucYon); // el çerçevesi F, S (serçe → işaret), F × S
    const S = _c2.crossVectors(_S, F); return q.setFromRotationMatrix(_m.makeBasis(F, S, _S)).multiply(z.elTers);
  }
  const _c2 = new THREE.Vector3(), _A = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, _B = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  function kollar() {
    const simdi = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, simdi - (onceki || simdi))); onceki = simdi;
    for (const [b, q, p] of ustKemik) { b.quaternion.copy(q); b.position.copy(p); }
    // araç bu karede ilerledi ama dünya matrisleri çizimde tazelenir: hedef (direksiyon) ve kemikler aynı karede olsun
    // (yoksa eller bir karelik yol kadar, 45 km/sa'te ~20 cm, direksiyonun gerisinde kalır)
    grup.updateWorldMatrix(true, false);
    model.updateMatrixWorld(true);
    grup.matrixWorld.decompose(_p, _gq, _s);
    const cerceve = elKok.parent ?? elKok; cerceve.updateWorldMatrix(true, true);
    cerceve.matrixWorld.extractBasis(_X, _Y, _Z); _X.normalize(); _Y.normalize(); _Z.normalize(); _O.setFromMatrixPosition(cerceve.matrixWorld);
    const f = simit ? simit.rotation.z : elKok.rotation.z, E = plan.guncelle(dt, f), yf = simit?.userData?.yaricap;
    for (const z of kolZincir) {
      const el = z.sx > 0 ? E.sol : E.sag, hs = z.sx > 0 ? -1 : 1, a = (hs > 0 ? 0 : Math.PI) + el.aci, L = z.L, bosta = el.birak;
      _r.copy(_X).multiplyScalar(Math.cos(a)).addScaledVector(_Y, Math.sin(a)); // merkezden dışa
      _c.copy(_O).addScaledVector(_r, yf ? yf(a - f) : R);                       // simidin o noktadaki ekseni
      // 1) kavrama: avuç simide dıştan ve önden yaslanır, parmaklar öne uzanıp simidi arkadan sarar, başparmak üstte
      const b = 0.42, ey_ = 0.20;
      _F.copy(_Z).multiplyScalar(-Math.cos(b)).addScaledVector(_r, Math.sin(b)); _P.copy(_r).multiplyScalar(-Math.cos(b)).addScaledVector(_Z, -Math.sin(b));
      _S.copy(_X).multiplyScalar(-Math.sin(a)).addScaledVector(_Y, Math.cos(a)).multiplyScalar(hs); // başparmak yanı: simit boyunca yukarı
      _F.multiplyScalar(Math.cos(ey_)).addScaledVector(_S, Math.sin(ey_)).normalize();
      elDonus(z, _F, _P, _A.q); _A.p.copy(_c).addScaledVector(_F, -L * 0.92).addScaledVector(_P, -(TUP + 0.016));
      // 2) avuç: el simidin sürücüye bakan yüzüne düz yaslanır; parmaklar ön kolun doğrultusunda ve açık, basınç avuç ayasında
      if (el.avuc > 0) {
        _e.copy(_c).sub(_O).addScaledVector(_X, -hs * 0.33).addScaledVector(_Y, 0.25); _e.addScaledVector(_Z, -_e.dot(_Z)).normalize();
        const g = 0.26; _F.copy(_e).multiplyScalar(Math.cos(g)).addScaledVector(_Z, Math.sin(g)); _P.copy(_Z).multiplyScalar(-Math.cos(g)).addScaledVector(_e, Math.sin(g));
        elDonus(z, _F, _P, _B.q); _B.p.copy(_c).addScaledVector(_F, -L * 0.62).addScaledVector(_P, -(TUP + 0.017));
        _A.p.lerp(_B.p, el.avuc).addScaledVector(_Z, 0.03 * Math.sin(Math.PI * el.avuc)); _A.q.slerp(_B.q, el.avuc);
      }
      // 3) boşta: el simitten sürücüye doğru ayrılıp dizin üstüne iner
      if (bosta > 0) {
        _B.p.copy(z.diz).applyMatrix4(grup.matrixWorld); _B.q.copy(_gq).multiply(z.dizDonus);
        _A.p.lerp(_B.p, bosta).addScaledVector(_Z, 0.07 * Math.sin(Math.PI * bosta)); _A.q.slerp(_B.q, bosta);
      }
      z.p.copy(_A.p); z.q.copy(_A.q); z.avuc = el.avuc; z.bosta = bosta; z.aci = el.aci;
    }
    uzan();
    for (const z of kolZincir) {
      const { avuc, bosta } = z, acik = eksik(z); _A.p.copy(z.p); _A.q.copy(z.q);
      if (acik > 0) dunyadaOtele(z.ust, _t.subVectors(z.p, dunyaKonum(z.ust, _w)).normalize().multiplyScalar(Math.min(0.12, acik)));
      _k.set(z.sx * 0.95, -1 + 0.5 * avuc * (1 - bosta), -0.45).applyQuaternion(_gq); // dirsek aşağı-dışa-geriye; avuç tepedeyken yana açılır
      _t.copy(_A.p); ikiKemikIK(z.ust, z.alt, z.uc, _t, _k);
      // bileğin burulması ön kola dağılır (yoksa bilek derisi burkulur)
      z.uc.matrixWorld.decompose(_w, _q2, _s); _q3.copy(_A.q).multiply(_q2.invert());
      dunyaKonum(z.uc, _w); dunyaKonum(z.alt, _v); _w.sub(_v).normalize();
      let bur = 2 * Math.atan2(_q3.x * _w.x + _q3.y * _w.y + _q3.z * _w.z, _q3.w); bur -= Math.round(bur / (2 * Math.PI)) * 2 * Math.PI;
      dunyadaDondur(z.alt, _q.setFromAxisAngle(_w, bur * 0.55));
      z.uc.matrixWorld.decompose(_w, _q2, _s); dunyadaDondur(z.uc, _q3.copy(_A.q).multiply(_q2.invert()));
      // parmaklar: kavrama ↔ açık avuç ↔ dizde gevşek
      const sik = (0.80 * (1 - avuc) + 0.14 * avuc) * (1 - bosta) + 0.28 * bosta;
      for (const p of z.parmak) p.b.quaternion.copy(p.acik).slerp(p.yumruk, p.bas ? sik * 0.9 : sik);
      z.uc.updateMatrixWorld(true);
      if (typeof window !== 'undefined' && window.__elOlc) window.__elOlc[z.y] = { aci: z.aci, avuc, birak: bosta, acik, uzak: dunyaKonum(z.uc, new THREE.Vector3()).distanceTo(_A.p), bur, yer: dunyaKonum(z.orta ?? z.uc, new THREE.Vector3()) }; // deneme
    }
  }

  // Uzak noktaya (simidin öbür yanı) gövde de uzanır: uzanan omuz öne döner, gövde hafif eğilir; kalanı kol köküne düşer.
  // Kabin bakışında omuzlar gözün altına alınır (gövde kollar yetişsin diye öne kurulmuştu: omuz görüş alanına giriyordu).
  const eksik = (z) => z.p.distanceTo(dunyaKonum(z.ust, _w)) - (z.la + z.lb) * 0.965;
  function uzan() {
    if (!omurga || kolZincir.length < 2) return;
    const [a, b] = kolZincir;
    if (icte) {
      _t.copy(dunyaKonum(a.ust, _v)).add(dunyaKonum(b.ust, _w)).multiplyScalar(-0.5);
      dunyadaOtele(omurga, _t.add(_w.set(ex, ey - 0.32, ez + 0.01).applyMatrix4(grup.matrixWorld)));
      const ortak = Math.min(eksik(a), eksik(b));
      if (ortak > 0) dunyadaOtele(omurga, _t.set(0, 0, ortak * 1.05).applyQuaternion(_gq));
    }
    const z = eksik(a) > eksik(b) ? a : b; let e = eksik(z);
    if (e <= 0) return;
    dunyadaDondur(omurga, _q.setFromAxisAngle(_ax.set(0, 1, 0).applyQuaternion(_gq), -z.sx * Math.min(0.42, e / 0.17)));
    dunyadaDondur(omurga, _q.setFromAxisAngle(_ax.set(1, 0, 0).applyQuaternion(_gq), Math.min(0.12, e * 0.8)));
    e = eksik(z);
    if (e > 0 && icte) dunyadaOtele(omurga, _t.subVectors(z.p, dunyaKonum(z.ust, _w)).normalize().multiplyScalar(e));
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
      const g = grup.localToWorld(_w.set(ex, ey + 0.22, ez - 0.20)); // gözün biraz gerisi: yakın kesme (0,33 m) görünen kolu yemesin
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
