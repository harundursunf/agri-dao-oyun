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

// Kabinde sürücünün gövdesi de kendi yerinde çizilir: aşağı bakınca kollar omza, omuzlar cekete bağlanır (kesik uç görünmez).
// Baş ve boyun kemik ölçeğiyle boynun köküne toplanır (basGizle): yaka içe kapanır, delik kalmaz. glb-karakter.js'in kolTut
// özniteliği (KESME: 0,5'ten küçükse çizilmez) sürücünün kopyasında her yerde 1'dir; öteki öznitelikler ortak kalır.
const govdeliGeo = new WeakMap();
function govdeTut(o) {
  const g = o.geometry; if (!o.isSkinnedMesh || !g.attributes.kolTut) return;
  let y = govdeliGeo.get(g);
  if (!y) {
    y = new THREE.BufferGeometry(); y.index = g.index; y.groups = g.groups; y.boundingBox = g.boundingBox; y.boundingSphere = g.boundingSphere; y.morphAttributes = g.morphAttributes; y.morphTargetsRelative = g.morphTargetsRelative;
    for (const [ad, x] of Object.entries(g.attributes)) y.setAttribute(ad, ad === 'kolTut' ? new THREE.BufferAttribute(new Uint8Array(x.count).fill(1), 1) : x);
    govdeliGeo.set(g, y); govdeliGeo.set(y, y);
  }
  o.geometry = y;
}

// Araç kurulurken: sürücü GLB karakter mi olacak (çizim seçili değilse)
export const glbSurucuSecili = () => secimDurumu.kod !== 'cizim';

export function glbSurucuKur({ grup, goz, alcalt = 0, yTaban, elKok, R, simit = null, cizimParcalari = [], cizimKafa = null, cizimGovde = null, mobil = false }) {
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
        govdeTut(o);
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
    model.position.x += ex - g.x; model.position.y += ey - alcalt - g.y; // alcalt: kabin gözü mindere göre yüksekse gövde bu kadar (m) aşağı oturur
    model.position.z += ez - g.z;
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
    ustKemik = Object.entries(kemik).filter(([ad]) => /^(spine_0[123]|neck_01|clavicle_|upperarm_|lowerarm_|hand_)/.test(ad)).map(([, b]) => [b, b.quaternion.clone(), b.position.clone()]);
    omurga = B('spine_03') ?? B('spine_02') ?? null; bel = [B('spine_01'), B('spine_02'), B('spine_03')].filter(Boolean);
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
      z.la0 = z.la = dunyaKonum(z.ust).distanceTo(dunyaKonum(z.alt)); z.lb0 = z.lb = dunyaKonum(z.alt).distanceTo(w); z.a = z.alt.position.clone().normalize(); z.b = z.uc.position.clone().normalize();
      // boştaki elin yeri: uyluğun üstü (araç yerelinde), avuç aşağıda, parmaklar ileri ve hafif içe
      const u = yerel(B(`thigh_${z.y}`) ?? z.ust), d = yerel(B(`calf_${z.y}`) ?? z.alt), n = d.clone().sub(u).normalize();
      const Fd = n.clone().add(new THREE.Vector3(-z.sx * 0.35, -0.05, 0)).normalize(), Pd = new THREE.Vector3(0, -1, 0); Pd.addScaledVector(Fd, -Pd.dot(Fd)).normalize();
      z.diz = u.lerp(d, 0.46).addScaledVector(Fd, -z.L * 0.6).addScaledVector(Pd, -(0.10 * olcek + 0.035));
      const Nd = Pd.clone().multiplyScalar(z.avucYon), Sd = Nd.clone().cross(Fd);
      z.dizDonus = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(Fd, Sd, Nd)).multiply(z.elTers);
    }
    plan.sifirla(); onceki = 0; coz = null;
  }

  // her kare: gövde ve kollar oturuş duruşuna döner, el planına (surucu-eller.js) göre bilekler simide ya da dize gider.
  // Simit çerçevesi (dirKok): +X sürücünün sağı, +Y yukarı, +Z sürücüye doğru; direksiyon açısı +Z çevresinde (+ sola).
  const plan = elPlaniKur(), TUP = 0.0185; // simidin yarı kalınlığı (m)
  const _t = new THREE.Vector3(), _k = new THREE.Vector3(), _m = new THREE.Matrix4(), _X = new THREE.Vector3(), _Y = new THREE.Vector3(), _Z = new THREE.Vector3(), _O = new THREE.Vector3();
  const _r = new THREE.Vector3(), _c = new THREE.Vector3(), _e = new THREE.Vector3(), _F = new THREE.Vector3(), _P = new THREE.Vector3(), _S = new THREE.Vector3(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion();
  let onceki = 0, omurga = null, bel = [];
  // F: bilekten parmak köküne, P: avucun baktığı yön (dik değilse düzeltilir) → el kemiğinin dünya dönüşü
  function elDonus(z, F, P, q) {
    P.addScaledVector(F, -P.dot(F)).normalize(); _S.copy(P).multiplyScalar(z.avucYon); // el çerçevesi F, S (serçe → işaret), F × S
    const S = _c2.crossVectors(_S, F); return q.setFromRotationMatrix(_m.makeBasis(F, S, _S)).multiply(z.elTers);
  }
  const _c2 = new THREE.Vector3(), _A = { p: new THREE.Vector3(), q: new THREE.Quaternion() }, _B = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
  // Direksiyon ve el planı son çözümden bu yana kıpırdamadıysa kollar yeniden çözülmez (kemiklerin yereli aynı kalır, dünya matrisini
  // çizici tazeler). Eşik bir pikselin altında: kabinde simitte 0,2 mm, dışarıdan bakarken 2 mm.
  let coz = null; // son çözümün { f, sol: [aci, avuc, birak], sag: […], icte }
  function ayniMi(f, E) {
    const p = icte ? 0.001 : 0.01;
    if (coz && coz.icte === icte && Math.abs(coz.f - f) < p && ['sol', 'sag'].every((y) => Math.abs(coz[y][0] - E[y].aci) < p && Math.abs(coz[y][1] - E[y].avuc) < p * 0.4 && Math.abs(coz[y][2] - E[y].birak) < p * 0.4)) return true;
    coz = { f, icte, sol: [E.sol.aci, E.sol.avuc, E.sol.birak], sag: [E.sag.aci, E.sag.avuc, E.sag.birak] }; return false;
  }
  function kollar() {
    const simdi = performance.now() / 1000, dt = Math.min(0.1, Math.max(0, simdi - (onceki || simdi))); onceki = simdi;
    const f = simit ? simit.rotation.z : elKok.rotation.z, E = plan.guncelle(dt, f), yf = simit?.userData?.yaricap;
    if (ayniMi(f, E)) return;
    for (const [b, q, p] of ustKemik) { b.quaternion.copy(q); b.position.copy(p); b.matrixAutoUpdate = true; }
    for (const z of kolZincir) { z.la = z.la0; z.lb = z.lb0; z.kA = z.kB = 1; }
    // araç bu karede ilerledi ama dünya matrisleri çizimde tazelenir: hedef (direksiyon) ve kemikler aynı karede olsun
    // (yoksa eller bir karelik yol kadar, 45 km/sa'te ~20 cm, direksiyonun gerisinde kalır)
    grup.updateWorldMatrix(true, false);
    model.updateMatrixWorld(true);
    grup.matrixWorld.decompose(_p, _gq, _s);
    const cerceve = elKok.parent ?? elKok; cerceve.updateWorldMatrix(true, true);
    cerceve.matrixWorld.extractBasis(_X, _Y, _Z); _X.normalize(); _Y.normalize(); _Z.normalize(); _O.setFromMatrixPosition(cerceve.matrixWorld);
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
      const sik = (0.80 * (1 - avuc) + 0.14 * avuc) * (1 - bosta) + 0.16 * bosta;
      for (const p of z.parmak) p.b.quaternion.copy(p.acik).slerp(p.yumruk, p.bas ? sik * (0.9 - 0.9 * bosta) : sik);
      if (z.kA > 1) uzat(z); else z.uc.updateMatrixWorld(true);
      if (typeof window !== 'undefined' && window.__elOlc) window.__elOlc[z.y] = { aci: z.aci, avuc, birak: bosta, acik, uzak: dunyaKonum(z.uc, new THREE.Vector3()).distanceTo(_A.p), bur, yer: dunyaKonum(z.orta ?? z.uc, new THREE.Vector3()) }; // deneme
    }
  }

  // Uzak noktaya (simidin öbür yanı) gövde de uzanır: uzanan omuz öne döner, gövde hafif eğilir; kalanı kol köküne düşer.
  // Kabin bakışında gövde gerçekteki yerine, gözün altına ve arkasına alınır (kollar yetişsin diye öne kurulmuştu: aşağı bakınca
  // omuzlar ve boyun deliği görünüyordu); aradaki uzaklığı kol boyu kapatır (KOL_UZAT kadar), yetmezse gövde öne gelir.
  const eksik = (z) => z.p.distanceTo(dunyaKonum(z.ust, _w)) - (z.la + z.lb) * 0.965;
  const KOL_UZAT = 0.17, OMUZ = [-0.29, -0.05]; // m: kolların en çok uzaması; omuzların göze göre yeri (yukarı, ileri)
  const belOtele = (v) => { _bv.copy(v).multiplyScalar(1 / bel.length); for (const b of bel) dunyadaOtele(b, _bv); }; // kayma bele yayılır
  const _bv = new THREE.Vector3();
  function uzan() {
    if (!omurga || kolZincir.length < 2) return;
    const [a, b] = kolZincir, pay = icte ? KOL_UZAT * 0.965 : 0;
    if (icte) {
      _t.copy(dunyaKonum(a.ust, _v)).add(dunyaKonum(b.ust, _w)).multiplyScalar(-0.5);
      if (typeof window !== 'undefined' && window.__elOlc) window.__elOlc.omuz = grup.worldToLocal(_t.clone().negate()).sub(new THREE.Vector3(ex, ey, ez)).toArray().map((v) => +v.toFixed(3)); // deneme
      belOtele(_t.add(_w.set(ex, ey + OMUZ[0], ez + OMUZ[1]).applyMatrix4(grup.matrixWorld)));
      const ortak = Math.min(eksik(a), eksik(b)) - pay;
      if (ortak > 0) belOtele(_t.set(0, 0, ortak * 1.05).applyQuaternion(_gq));
    }
    const z = eksik(a) > eksik(b) ? a : b; let e = eksik(z) - pay * 0.6;
    if (e > 0) {
      dunyadaDondur(omurga, _q.setFromAxisAngle(_ax.set(0, 1, 0).applyQuaternion(_gq), -z.sx * Math.min(0.42, e / 0.17)));
      dunyadaDondur(omurga, _q.setFromAxisAngle(_ax.set(1, 0, 0).applyQuaternion(_gq), Math.min(0.12, e * 0.8)));
      e = eksik(z) - pay;
      if (e > 0 && icte) belOtele(_t.subVectors(z.p, dunyaKonum(z.ust, _w)).normalize().multiplyScalar(e));
    }
    if (icte) for (const y of kolZincir) { // kol boyu: dörtte üçü üst kolda (görüş alanının dışında kalan parça)
      const u = Math.max(0, eksik(y) / 0.965); if (u <= 0) continue;
      y.kA = 1 + u * 0.75 / y.la0; y.kB = 1 + u * 0.25 / y.lb0; y.la = y.la0 * y.kA; y.lb = y.lb0 * y.kB;
      y.alt.position.multiplyScalar(y.kA); y.uc.position.multiplyScalar(y.kB); y.ust.updateMatrixWorld(true);
    }
  }
  // kolun uzaması derinin tamamına yayılır: kemikler kendi doğrultularında esner (kalınlık ve el değişmez)
  const _M = new THREE.Matrix4(), _M2 = new THREE.Matrix4();
  const esne = (m, v, k) => { const c = k - 1, { x, y, z } = v; return m.set(1 + c * x * x, c * x * y, c * x * z, 0, c * x * y, 1 + c * y * y, c * y * z, 0, c * x * z, c * y * z, 1 + c * z * z, 0, 0, 0, 0, 1); };
  function uzat(z) {
    for (const b of [z.ust, z.alt, z.uc]) { b.updateMatrix(); b.matrixAutoUpdate = false; }
    z.ust.matrix.multiply(esne(_M, z.a, z.kA));
    z.alt.matrix.premultiply(esne(_M, z.a, 1 / z.kA)).multiply(esne(_M2, z.b, z.kB));
    z.uc.matrix.premultiply(esne(_M, z.b, 1 / z.kB));
    z.ust.updateMatrixWorld(true);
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
    if (durum !== 'hazir' || !model) { cizimGoster(durum === 'hata'); return; } // model inerken koltuk boş: eski çizim adam bir an görünmesin
    cizimGoster(false);
    model.visible = true;
    kollar();
    basGizle();
  }

  // kabin kamerası başın gerisinde: baş kemiği küçülür (yüz), saç/göz/kirpik ağları gizlenir (boyuna da bağlılar)
  function basGizle() {
    if (bas) bas.scale.setScalar(icte ? 1e-4 : 1);
    if (kemik?.neck_01) kemik.neck_01.scale.setScalar(icte ? 0.03 : 1);
    for (const m of basAglar) m.visible = !icte;
    // kabinde kameranın çevresi (ense, omuzlar) çizilmez: kesme küresi kabin gözünde (sahibi bu araç)
    if (icte && model?.visible) {
      const g = grup.localToWorld(_w.set(ex, ey + 0.22, ez - 0.20)); // gözün biraz gerisi: yakın kesme (0,33 m) görünen kolu yemesin
      KESME.value.set(g.x, g.y, g.z, 1.2); KESME.sahip = grup; // sürücünün bütün gövdesi içinde kalsın: yalnız kollar ve eller
    } else if (KESME.sahip === grup) { KESME.value.w = 0; KESME.sahip = null; }
  }

  function icGorunum(acik) {
    icte = !!acik;
    const cizimde = durum === 'hata' || secimDurumu.kod === 'cizim';
    if (cizimKafa) cizimKafa.visible = !icte && cizimde;
    if (cizimGovde) cizimGovde.visible = !icte && cizimde;
    basGizle();
    model?.updateMatrixWorld(true);
  }

  return { guncelle, icGorunum };
}
