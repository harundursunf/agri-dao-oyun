// "Berfin: B Yüzü" hikâyesinde Berfin'in dışarıdaki gövdesi: ayakta bekler, el sallar, bakar, konuşur, yürür. Model: modeller/karakter/berfin.glb (Tripo).
// Hareket motoru, geçişler ve ayak kilidi glb-karakter.js'tendir (yayanınki). Burada onun üstüne şunlar eklenir:
//   duruş: kayıtlar erkek yürüyüşüdür. Ayaklar birbirine yaklaşır, uçları hafif dışa döner, kalça basılan yana yükselir
//   bakış: baş, boyun ve biraz omurga oyuncuyu izler; göz önce gider. El sallama, konuşurken el hareketi, eldeki eşya: kollar
//   yüz: çene ve dudak oturan-canli.js'ten (Apo ile aynı); duygu üstüne eklenir
// Boy: model 1,76 m, burada koltuktaki gibi OLCEK ile 1,62 m. Hareket motoru ve ekler modelin kendi ölçüsünde çalışır: kare boyunca dünya 1/OLCEK kadar büyütülmüş sayılır
//   (yer, hız, zemin, bakılan nokta), kemikler hesaplanınca grup gerçek yerine ve ölçeğine konur. Adım boyu, ayak kilidi ve taban böylece kendiliğinden uyar.
//   const g = govdeKur(ctx, { mobil });      // grup sahneye burada eklenir; goster(true) denene kadar gizli
//   g.yerles(x, z, yon); g.goster(true);     // bekleme yeri: arabadan kaçar ya da oyuncuya dönerse sonra buraya ve bu yöne döner
//   await g.yuru([{ x, z }, …, { x, z, yon? }], 1.25)   // true: vardı (yon verildiyse o yana da döndü) · false: dur(), birak() ya da yeni yuru ile kesildi
//   g.bak(x, y, z) belli bir yere bakar; g.bak(null) yine oyuncuyu izler · g.salla(true) ara ara sallar, false indirir
//   g.konus(seviye, duygu): seviye 0–1 her karede ya da satır başında bir kez; hep aynı sayı gelirse hece ritmi burada üretilir. duygu: 'mutlu' | 'uzgun' | 'saskin' | 'kizgin' | yok
//   g.tasi(nesne): sol elinde taşır (teyp); tasi(null) bırakır · g.bas(v3): başının ortası (konuşma balonu) · g.konum: { x, y, z, yon, yuruyor, uzak }
//   g.birak(): yürüyüş, bakış, el ve söz biter, gizlenir; model bellekte kalır, yeniden yerles + goster ile kullanılır
// Yük: 350 m'de boşta iner ve gölgelendiricisi derlenir; 160 m'den uzakta çizilmez ve kemikleri hesaplanmaz (yürüyüşü yine ilerler, söz askıda kalmaz).
// Deneme: node araclar/berfin-govde-dene.mjs
import * as THREE from './lib/three.module.js';
import { glbKarakterOlustur, glbVeri, gevsekEl, onDerle } from './glb-karakter.js';
import { dunyaKonum, dunyadaDondur, dunyadaOtele, yonelt, ikiKemikIK } from './iskelet-ik.js';
import { konusanYuzKur } from './oturan-canli.js';
import { canliKaynagiEkle } from './canli-engel.js';
import { kayitliAraclar } from './arac-engel.js';

export const OLCEK = 0.92; // berfin-koltuk.js GOVDE.olcek ile aynı kalmalı (deneme betiği karşılaştırır)
const YUKLE = 350, GORUS = 160;          // m: model iner · çizilir
const IZLE = 45, DON = [4.5, 6.5];       // m: bakışıyla izler · gövdesini de döndürür (girince, çıkınca)
const IVME = 3.2, DURMA = 2.4, DONUS = [2.3, 12]; // m/s², m/s², yürürken dönüş [rad/sn, rad/sn²]
const D = Math.PI / 180;
const sinir = (x, a, b) => Math.max(a, Math.min(b, x));
const yum = (t) => { t = sinir(t, 0, 1); return t * t * (3 - 2 * t); };
const aciFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const yak = (x, h, k, dt) => x + (h - x) * (1 - Math.exp(-k * dt));
// yaylı yaklaşma (kritik sönüm): y = { x, v }
const yay = (y, hedef, w, dt) => { const e = Math.exp(-w * dt), d = y.x - hedef, b = y.v + w * d; y.x = hedef + (d + b * dt) * e; y.v = (y.v - w * b * dt) * e; return y.x; };
// konusma.js'in ses yokken kullandığı sahte hece şiddeti (yapaySiddet)
const heceler = (t) => Math.max(0, Math.sin(t * 15) * 0.5 + Math.sin(t * 9.1 + 1) * 0.35) * (Math.sin(t * 2.3) > -0.8 ? 0.7 : 0.1);
const DUYGU = { mutlu: 'Mutlu', uzgun: 'Uzgun', kizgin: 'Sinirli', saskin: 'Saskin' };
const PARMAK = /^(index|middle|ring|pinky|thumb)_0[123]_/;

// ---- konuşurken kollar: Apo'nun konuşma kayıtları (hareket-otur, Rocketbox MIT); kol dönüşleri omurgaya göredir, ayakta da geçerli ----
let elVeriP = null;
const elVeri = () => (elVeriP ??= (async () => {
  const taban = new URL('./modeller/karakter/hareket-otur', import.meta.url).href, [j, b] = await Promise.all([fetch(`${taban}.json`), fetch(`${taban}.bin`)]);
  if (!j.ok || !b.ok) throw new Error(`konuşma hareketi yok (${j.status}/${b.status})`);
  const bilgi = await j.json(), tampon = await b.arrayBuffer(), n = bilgi.govde.length + bilgi.kollar.length;
  return { kollar: bilgi.kollar, kay: bilgi.govde.length, klipler: bilgi.klipler.filter((k) => k.tur === 'konus').map((k) => ({ ad: k.ad, kare: k.kare, sure: k.sure_s, don: new Int16Array(tampon, k.don, n * k.kare * 4), agir: new Uint8Array(tampon, k.agir, k.kare * 2) })) };
})().catch((h) => { elVeriP = null; throw h; }));

// Yüzün önü (dudak, diş, çene) boyun kemiğine de %15–20 bağlı: baş boyundan ayrı dönünce ağız içi dudağın kenarından taşıyordu (berfin-koltuk.js yuzuBasaBagla
// ile aynı düzeltme). O pay başa verilir; ağırlık dizisi dışındaki diziler ortak kalır. Yerler, hiç oynatılmayan asıl sahneden (dinlenme duruşu) okunur.
function yuzuBasaBagla(model, asil) {
  const kaynak = [], v = new THREE.Vector3(); asil.traverse((o) => { if (o.isSkinnedMesh) kaynak.push(o); }); let no = 0;
  model.traverse((o) => {
    if (!o.isSkinnedMesh) return; const a = kaynak[no++], g = o.geometry, I = g.attributes.skinIndex, W = g.attributes.skinWeight, W2 = W.clone(), ad = o.skeleton.bones.map((b) => b.name);
    for (let i = 0; i < W.count; i++) {
      let bas = -1, boyun = -1, cene = -1; for (let j = 0; j < 4; j++) if (W.getComponent(i, j) > 0) { const n = ad[I.getComponent(i, j)]; if (n === 'head') bas = j; else if (n === 'cene') cene = j; else if (n === 'neck_01') boyun = j; }
      if (bas < 0) bas = cene; if (bas < 0 || boyun < 0) continue; a.getVertexPosition(i, v).applyMatrix4(a.matrixWorld); // çene de başın çocuğu
      const pay = yum((v.y - 1.475) / 0.02) * yum((v.z - 0.01) / 0.04) * W.getComponent(i, boyun); if (pay > 0) { W2.setComponent(i, bas, W.getComponent(i, bas) + pay); W2.setComponent(i, boyun, W.getComponent(i, boyun) - pay); }
    }
    const y = new THREE.BufferGeometry(); y.name = g.name; y.setIndex(g.index); y.morphAttributes = g.morphAttributes; y.morphTargetsRelative = g.morphTargetsRelative; for (const b of g.groups) y.addGroup(b.start, b.count, b.materialIndex);
    for (const [n, x] of Object.entries(g.attributes)) y.setAttribute(n, n === 'skinWeight' ? W2 : x); o.geometry = y;
  });
}

// ---- motorun duruşunun üstüne eklenenler. Motor her karede kemikleri temiz hâline döndürür; buradaki ekler birikmez ----
// Ölçüm (berfin, kayıtlar olduğu gibi): dururken bilekler 27 cm ayrık, yürürken ayak uçları 6–10° içe dönüktü (çizmenin ucu dinlenmede yalnız 6° dışarıda, kayıtlar 20° sayıyor).
const AYAK = { dar: [0.04, 0.03], don: { dur: [11, 0], yuru: [13, -16] } }, KOL_ACIK = [3.4 * D, 5.4 * D]; // m: her bilek içe (dururken, yürürken) · derece (+ sola): sol, sağ ayak · üst kol ve ön kol dışa: eller kalçaya değiyordu
function pozKur({ model, K, dinlenme, klipler }) {
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  const ex = V(), ey = new THREE.Vector3(0, 1, 0), ez = V(), kok = V(), mq = Q(), mqT = Q(), olc = V(), _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _q = Q(), _r = Q(), _s = Q(), _t = Q();
  // dinlenme duruşundan: başın önü, kolların kendi eksenleri
  const dq = (ad) => dinlenme[ad].getWorldQuaternion(Q()), dp = (ad) => dunyaKonum(dinlenme[ad]);
  const basOn = new THREE.Vector3(0, 0, 1).applyQuaternion(dq('head').invert());
  const _m = new THREE.Matrix4(), _x = V(), eksen = (q, y, n) => q.setFromRotationMatrix(_m.makeBasis(y, n, _x.crossVectors(y, n))); // ilk eksen: uzun yön, ikinci: ona dik
  const dik = (v, y) => v.addScaledVector(y, -v.dot(y)).normalize();
  const kolTaban = (y) => { // kemiğin dünya dönüşü = eksen(uzun yön, dirsek menteşesi) · buradaki yerel dönüş
    const u = dp(`upperarm_${y}`), d = dp(`lowerarm_${y}`), h = dp(`hand_${y}`), U = d.clone().sub(u).normalize(), F = h.clone().sub(d).normalize(), n = V().crossVectors(U, F).normalize();
    const parmakYon = dp(`middle_01_${y}`).sub(h).normalize(), yan = dik(dp(`index_01_${y}`).sub(dp(`pinky_01_${y}`)), parmakYon); // yan: serçeden işarete
    return { ust: eksen(Q(), U, n).invert().multiply(dq(`upperarm_${y}`)), on: eksen(Q(), F, n).invert().multiply(dq(`lowerarm_${y}`)), el: eksen(Q(), parmakYon, yan).invert().multiply(dq(`hand_${y}`)) };
  };
  const KOL = kolTaban('r'), KOL_EL = dq('lowerarm_r').invert().multiply(dq('hand_r'));
  const kapali = gevsekEl(dinlenme, klipler, 0.9, 0.7); // eşya taşıyan el
  const parmaklar = (y) => Object.keys(K).filter((ad) => PARMAK.test(ad) && ad.endsWith(`_${y}`)).map((ad) => ({ ad, b: K[ad], duz: dinlenme[ad].quaternion.clone(), kapali: kapali.get(dinlenme[ad]) }));
  const PAR = { l: parmaklar('l'), r: parmaklar('r') };

  const yerelDon = (b, dunya, h) => b.parent.getWorldQuaternion(h).invert().multiply(dunya).normalize(); // dünya dönüşü → yerel
  const karisim = (b, dunya, w) => { if (w <= 0) return; b.quaternion.slerp(yerelDon(b, dunya, _q), w).normalize(); b.updateMatrixWorld(true); };

  // --- ayaklar: her ayağın motorun koyduğu yerden kayması (c) yerdeyken dünyada sabit kalır, havadayken hedefe gider ---
  const ayak = ['l', 'r'].map((y, no) => ({ y, no, s: y === 'l' ? 1 : -1, ust: K[`thigh_${y}`], alt: K[`calf_${y}`], uc: K[`foot_${y}`], par: K[`ball_${y}`], c: V(), don: 0, A: V(), C: V(), C0: V(), q: Q(), yer: 0 }));
  const parY = (dp('ball_l').y + dp('ball_r').y) / 2;
  let yuv = 0, kay = 0, wYuru = 0;
  function durus(dt, { hiz, ilk }) {
    wYuru = ilk ? sinir(hiz / 0.6, 0, 1) : yak(wYuru, sinir(hiz / 0.6, 0, 1), 6, dt);
    for (const a of ayak) { dunyaKonum(a.uc, a.A); dunyaKonum(a.par, a.C); a.uc.getWorldQuaternion(a.q); }
    // kalça: yürürken havadaki bacağın yanı ~3° iner; dururken ağırlığın olduğu yan yükselir
    const [l, r] = ayak, pel = K.pelvis, py = dunyaKonum(pel, _a), yan = (py.x - (l.A.x + r.A.x) / 2) * ex.x + (py.z - (l.A.z + r.A.z) / 2) * ex.z; // + : ağırlık solda
    const hedef = wYuru * 0.055 * sinir((r.A.y - l.A.y) / 0.1, -1, 1) + (1 - wYuru) * sinir(yan * 1.5, -0.075, 0.075);
    yuv = ilk ? hedef : yak(yuv, hedef, 9, dt); kay = ilk ? 0 : yak(kay, (1 - wYuru) * sinir(yan * 0.35, -0.014, 0.014), 4, dt);
    dunyadaOtele(pel, _b.copy(ex).multiplyScalar(kay).addScaledVector(ey, -Math.abs(Math.sin(yuv)) * 0.104 - 0.002));
    dunyadaDondur(pel, _q.setFromAxisAngle(ez, yuv)); dunyadaDondur(K.spine_01, _q.setFromAxisAngle(ez, -yuv * 0.8)); dunyadaDondur(K.spine_03, _q.setFromAxisAngle(ez, -yuv * 0.45));
    for (const a of ayak) {
      const v = Math.hypot(a.C.x - a.C0.x, a.C.z - a.C0.z) / dt; a.C0.copy(a.C);
      const don = D * (AYAK.don.dur[a.no] * (1 - wYuru) + AYAK.don.yuru[a.no] * wYuru); _b.copy(ex).multiplyScalar(-a.s * (AYAK.dar[0] * (1 - wYuru) + AYAK.dar[1] * wYuru));
      a.yer = v < 0.3 && a.C.y - kok.y < parY + 0.03 ? 1 : 0;
      if (ilk || v > 12) { a.c.copy(_b); a.don = don; } else if (!a.yer) { a.c.lerp(_b, 1 - Math.exp(-11 * dt)); a.don = yak(a.don, don, 11, dt); }
      // ayak ucu motorunkinden c kadar ötede; bilek onun çevresinde döner (topuk kalkarken uç yerinde kalır)
      _r.setFromAxisAngle(ey, a.don); _c.copy(a.C).add(a.c).sub(_a.subVectors(a.C, a.A).applyQuaternion(_r));
      const kalca = dunyaKonum(a.ust, _a), diz = dunyaKonum(a.alt, _e), boy = kalca.distanceTo(diz) + diz.distanceTo(dunyaKonum(a.uc, _d)), u = _c.distanceTo(kalca);
      if (u > boy * 0.998) _c.sub(kalca).multiplyScalar((boy * 0.998) / u).add(kalca); // bacak dümdüz kilitlenmesin
      _d.sub(kalca).normalize(); diz.sub(kalca); diz.addScaledVector(_d, -diz.dot(_d)).addScaledVector(ez, 0.01).applyQuaternion(_s.setFromAxisAngle(ey, a.don * 0.45)); // diz de biraz ayakla döner
      ikiKemikIK(a.ust, a.alt, a.uc, _c, diz);
      a.uc.quaternion.copy(yerelDon(a.uc, _r.multiply(a.q), _q)); a.uc.updateMatrixWorld(true);
    }
  }

  function kollar() { for (const [y, s] of [['l', 1], ['r', -1]]) { dunyadaDondur(K[`upperarm_${y}`], _q.setFromAxisAngle(ez, s * KOL_ACIK[0])); dunyadaDondur(K[`lowerarm_${y}`], _q.setFromAxisAngle(ez, s * KOL_ACIK[1])); } }

  // --- bakış: hedefe çevrilecek açının omurga, boyun ve başa payı; gözün kendi payı küçüktür (şekil ~7°) ---
  const by = { x: 0, v: 0 }, bp = { x: 0, v: 0 }, PAY = [['spine_02', 0.1, 0], ['spine_03', 0.14, 0.05], ['neck_01', 0.32, 0.4], ['head', 0.44, 0.55]]; let goz = 0, kacT = 2, kac = 0, kacE = 0;
  function bakis(dt, hedef, w, konusuyor, ilk) {
    K.head.getWorldQuaternion(_q); _b.copy(basOn).applyQuaternion(_q).applyQuaternion(mqT); const y0 = Math.atan2(_b.x, _b.z), p0 = Math.asin(sinir(_b.y, -1, 1)); let hy = 0, hp = 0, tam = y0;
    if (hedef && w > 0.001) {
      dunyaKonum(K.head, _a).addScaledVector(ey, 0.085); _c.subVectors(hedef, _a).applyQuaternion(mqT); const yaw = Math.atan2(_c.x, _c.z), pit = Math.atan2(_c.y, Math.hypot(_c.x, _c.z));
      // arada gözünü kaçırır: kimse birine kırpmadan bakmaz; konuşurken daha sık
      if ((kacT -= dt) <= 0) { if (kac) { kac = kacE = 0; kacT = 2.5 + Math.random() * (konusuyor ? 2 : 4.5); } else { kac = (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.14); kacE = -0.03 - Math.random() * 0.06; kacT = 0.5 + Math.random() * 0.8; } }
      const g = w * (1 - yum((Math.abs(yaw) - 1.75) / 0.6)); // arkasında kalana boynunu zorlamaz
      hy = sinir(yaw + kac * 0.6 - y0, -1.22, 1.22) * g; hp = sinir(pit + kacE - p0, -0.5, 0.42) * g; tam = (yaw + kac) * g + y0 * (1 - g);
    }
    if (ilk) { by.x = hy; bp.x = hp; by.v = bp.v = 0; } else { yay(by, hy, 5.2, dt); yay(bp, hp, 5.2, dt); }
    _b.copy(ex).applyAxisAngle(ey, by.x * 0.8);
    for (const [ad, py, pp] of PAY) dunyadaDondur(K[ad], _q.setFromAxisAngle(_b, -bp.x * pp).multiply(_r.setFromAxisAngle(ey, by.x * py)));
    goz = sinir((tam - (y0 + by.x)) / 0.13, -1, 1);
  }

  // --- el sallama (sağ kol). guc 0: yakındaki birine, omuz hizasında küçük · 1: uzaktaki arabaya, baş üstünde ve geniş ---
  const SAL = { t: -1, sure: 0, guc: 0 }, X = V(), Z = V(), U = V(), F = V(), N = V(), EL = V(), YAN = V(), onQ = Q(), elQ = Q(); let wSal = 0;
  function salla(dt, onYon) {
    wSal = 0; if (SAL.t < 0) return; SAL.t += dt; const { t, sure, guc } = SAL, KALK = 0.55, IN = 0.7; if (t > sure) { SAL.t = -1; return; }
    const w1 = yum(t / KALK) * (1 - yum((t - (sure - IN)) / IN)), w2 = yum((t - 0.08) / KALK) * (1 - yum((t - (sure - IN) + 0.1) / IN)); wSal = w1; // ön kol üst kolu biraz geriden izler
    const ph = 2 * Math.PI * (1.95 - 0.35 * guc) * Math.max(0, t - 0.35), gen = yum((t - 0.3) / 0.3) * (1 - yum((t - (sure - IN)) / 0.35)), sal = Math.sin(ph) * gen, gec = Math.sin(ph - 0.7) * gen;
    _r.setFromAxisAngle(ey, sinir(onYon, -0.7, 0.7)).premultiply(mq); X.set(-1, 0, 0).applyQuaternion(_r); Z.set(0, 0, 1).applyQuaternion(_r); // çerçeve: önü baktığı yön (gövdeden en çok 40° ayrı), X sağ yanı
    dunyadaDondur(K.clavicle_r, _q.setFromAxisAngle(ez, -(0.05 + 0.13 * guc) * w1));
    const a1 = 0.12 + (0.2 + 0.12 * guc) * sal, a2 = a1 - 0.1 + (0.2 + 0.1 * guc) * gec, yon = (h, a, on) => h.copy(X).multiplyScalar(Math.sin(a)).addScaledVector(ey, Math.cos(a)).addScaledVector(Z, on).normalize();
    U.copy(X).multiplyScalar(0.5 + 0.05 * guc).addScaledVector(ey, -0.62 + 0.8 * guc + 0.02 * sal).addScaledVector(Z, 0.5 - 0.1 * guc).normalize(); yon(F, a1, 0.24 - 0.1 * guc); N.crossVectors(U, F).normalize();
    karisim(K.upperarm_r, eksen(_s, U, N).multiply(KOL.ust), w1);
    yon(EL, a2, 0.12); dik(YAN.copy(X).negate().addScaledVector(Z, 0.12), EL); eksen(elQ, EL, YAN).multiply(KOL.el); eksen(onQ, F, N).multiply(KOL.on); // sağ avuç karşıya: işaret parmağı gövdeye yakın yanda
    const q = _t.copy(onQ).multiply(KOL_EL).invert().premultiply(elQ), b = 2 * Math.atan2(q.x * F.x + q.y * F.y + q.z * F.z, q.w), bur = Math.atan2(Math.sin(b), Math.cos(b)); // bilek burulmasının çoğu ön kola verilir: kumaş tek yerde sıkılmasın
    karisim(K.lowerarm_r, _s.setFromAxisAngle(F, bur * 0.6).multiply(onQ), w2); karisim(K.hand_r, elQ, w2);
    for (const p of PAR.r) p.b.quaternion.slerp(p.duz, w2 * (/^thumb/.test(p.ad) ? 0.3 : 0.62));
  }

  // --- konuşurken kollar ---
  let E = null, wEl = 0, J = null, Jt = 0, araT = 0, wTas = 0; const son = [], jq = Array.from({ length: 8 }, Q), jw = [0, 0], hed = [0, 0];
  elVeri().then((v) => { E = v; }).catch((h) => console.warn('Berfin konuşurken elini oynatamayacak:', h?.message ?? h));
  function jest(dt, konusuyor, izin) {
    if (!E) return; const surer = konusuyor && izin; wEl = yak(wEl, surer ? 1 : 0, surer ? 5 : 3.2, dt);
    if (J && (Jt += dt) >= J.sure) { J = null; araT = 0.3 + Math.random() * 1.4; }
    if (!J && surer && (araT -= dt) <= 0) { const L = E.klipler.filter((k) => !son.includes(k) && k.sure < 5); J = L[Math.floor(Math.random() * L.length)]; Jt = 0; son.unshift(J); son.length = Math.min(son.length, 4); }
    hed[0] = hed[1] = 0;
    if (J) {
      const u = sinir((Jt / J.sure) * (J.kare - 1), 0, J.kare - 1.001), i = Math.floor(u), f = u - i, kenar = Math.min(1, Jt / 0.4, (J.sure - Jt) / 0.4), d = J.don;
      for (const y of [0, 1]) hed[y] = ((J.agir[i * 2 + y] * (1 - f) + J.agir[i * 2 + 2 + y] * f) / 255) * kenar;
      for (let no = 0; no < 8; no++) { const a = ((E.kay + no) * J.kare + i) * 4; jq[no].set(d[a] * (1 - f) + d[a + 4] * f, d[a + 1] * (1 - f) + d[a + 5] * f, d[a + 2] * (1 - f) + d[a + 6] * f, d[a + 3] * (1 - f) + d[a + 7] * f).normalize(); }
    }
    for (const y of [0, 1]) jw[y] = yak(jw[y], hed[y], 10, dt);
    const guc = (y) => yum(jw[y]) * wEl * (y ? 1 - wSal : 1 - wTas);
    for (let no = 0; no < 8; no++) { const w = guc(no >> 2) * 0.86; if (w > 0.001) { const b = K[E.kollar[no]]; b.quaternion.slerp(jq[no], w); b.updateMatrixWorld(true); } }
    for (const y of [0, 1]) { const w = guc(y); if (w > 0.01) dunyadaDondur(K[y ? 'upperarm_r' : 'upperarm_l'], _q.setFromAxisAngle(ey, (y ? -1 : 1) * 0.13 * w)); } // omuzları kayıttaki adamınkinden dar: eller önde birbirine girmesin
  }

  // --- sol elde taşınan eşya: kol aşağı uzanır, az sallanır, parmaklar kapalı; eşya dik durur ---
  function tasima(dt, nesne, ilk) { // nesne: tasi()'nin kabı
    wTas = ilk ? (nesne ? 1 : 0) : yak(wTas, nesne ? 1 : 0, 5, dt); if (wTas < 0.002) { wTas = 0; return; }
    for (const [a, b, x, z] of [['upperarm_l', 'lowerarm_l', 0.2, 0.02], ['lowerarm_l', 'hand_l', 0.14, 0.1]]) yonelt(K[a], K[b], dunyaKonum(K[a], _d).addScaledVector(ex, x).addScaledVector(ey, -1).addScaledVector(ez, z), wTas * 0.82);
    for (const p of PAR.l) p.b.quaternion.slerp(p.kapali, wTas); K.hand_l.updateMatrixWorld(true);
    if (!nesne) return; dunyaKonum(K.hand_l, _a).lerp(dunyaKonum(K.middle_01_l, _b), 0.95); // kulp avucun içinde
    if (!nesne.userData.kulp) { const k = new THREE.Box3().setFromObject(nesne, true), y = nesne.getWorldPosition(_c).y; nesne.userData.kulp = k.isEmpty() ? 0.001 : k.max.y - y; }
    nesne.parent.worldToLocal(_a); nesne.position.set(_a.x, _a.y - nesne.userData.kulp, _a.z); nesne.rotation.set(0, Math.PI / 2, 0);
  }

  // --- yüz: çene, dudak ve göz kırpma Apo ile aynı kod; duygu, bakış ve gülümseme buradan ---
  const yuzler = []; model.traverse((o) => { if (o.morphTargetDictionary?.Kirp != null) yuzler.push({ d: o.morphTargetDictionary, w: o.morphTargetInfluences }); });
  const yuzKonus = konusanYuzKur(model, K, new Map([[K.cene, dinlenme.cene.quaternion.clone()]]));
  const ifade = { Mutlu: 0, Uzgun: 0, Sinirli: 0, Saskin: 0 }, HIZ = { Mutlu: 5, Uzgun: 3.5, Sinirli: 5, Saskin: 8 }, GUC = { Mutlu: 0.85, Uzgun: 0.8, Sinirli: 0.6, Saskin: 0.8 }; let vurgu = 0, acik = 0, sonBakis = 0;
  function yuz(dt, seviye, konusuyor, duygu, gulum) {
    acik = yuzKonus?.(dt, seviye, false, true, null) ?? 0; vurgu = yak(vurgu, acik, 6, dt); const ad = DUYGU[duygu];
    for (const a in ifade) { const h = a === ad ? (konusuyor && a === 'Mutlu' ? 0.65 : GUC[a]) : a === 'Mutlu' && !ad ? gulum : 0; ifade[a] = yak(ifade[a], h, HIZ[a], dt); } // gülerken konuşur: dudak hecelere yer bırakır
    sonBakis = yak(sonBakis, goz, 22, dt); const kis = 0.1 * ifade.Mutlu + 0.05 * ifade.Uzgun + 0.18 * ifade.Sinirli;
    for (const { d, w } of yuzler) { const kapak = w[d.Kirp]; w[d.Kirp] = kis + (1 - kis) * kapak; w[d.Bakis] = sonBakis * (1 - kapak); w[d.Mutlu] = ifade.Mutlu; w[d.Uzgun] = ifade.Uzgun; w[d.Sinirli] = ifade.Sinirli; w[d.Saskin] = Math.max(ifade.Saskin, vurgu * 0.32 * (1 - ifade.Uzgun)) * (1 - kapak); }
    // baş: hecelerde küçük onay, üzgünken öne düşer, gülerken yana yatar
    dunyadaDondur(K.head, _q.setFromAxisAngle(ex, 0.13 * vurgu + 0.07 * ifade.Uzgun - 0.03 * ifade.Saskin)); dunyadaDondur(K.head, _q.setFromAxisAngle(ez, 0.045 * ifade.Mutlu - 0.035 * ifade.Uzgun));
  }

  return {
    SAL, ayak, ifade, KOL,
    get salW() { return wSal; }, get acik() { return acik; }, get jest() { return J?.ad ?? null; }, get bakAci() { return by.x; },
    sallaBasla(guc) { if (SAL.t < 0) Object.assign(SAL, { t: 0, guc, sure: 2.65 + Math.random() * 0.5 }); },
    sallaBitir() { if (SAL.t >= 0 && SAL.sure - SAL.t > 0.7) SAL.sure = SAL.t + 0.7; },
    // d: { hiz, hedef: bakılacak yer | null, bakW, onYon: oyuncunun gövdeye göre yönü, seviye, konusuyor, duygu, gulum, esya, ilk }
    uygula(dt, d) {
      model.parent?.updateWorldMatrix(true, false); model.updateMatrixWorld(true); model.matrixWorld.decompose(kok, mq, olc); mqT.copy(mq).invert(); ex.set(1, 0, 0).applyQuaternion(mq); ez.set(0, 0, 1).applyQuaternion(mq);
      durus(dt, d); kollar(); bakis(dt, d.hedef, d.bakW, d.konusuyor, d.ilk); salla(dt, d.onYon); jest(dt, d.konusuyor, d.hiz < 0.3); tasima(dt, d.esya, d.ilk); yuz(dt, d.seviye, d.konusuyor, d.duygu, d.gulum);
    },
  };
}

export function govdeKur(ctx, { mobil = false } = {}) {
  const { zemin, sahne } = ctx, grup = new THREE.Group(); grup.name = 'berfin'; grup.visible = false; sahne?.add(grup);
  const P = { x: 0, y: 0, z: 0, yon: 0 }, EV = { x: 0, z: 0, yon: 0 }; // yeri · bekleme yeri
  const yuzey = (x, z) => { const y = zemin.ustYuzey ? zemin.ustYuzey(x, z) : zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z); return Number.isFinite(y) ? y : P.y; };
  let acik = false, yerlesti = false, k = null, poz = null, hazirP = null, tekrar = 0, hiz = 0, donW = 0, uzak = Infinity, zaman = 0, birikim = 0, say = 0, ilk = true, esya = null, donuyor = false, yakinda = false;

  const yerine = () => { grup.position.set(P.x, P.y, P.z); grup.rotation.set(0, P.yon, 0); grup.scale.setScalar(OLCEK); };
  const S1 = 1 / OLCEK, zeminM = (x, z) => yuzey(x * OLCEK, z * OLCEK) * S1; // motorun gördüğü zemin (model ölçüsünde)

  // ---- yükleme ----
  const hazirla = () => (hazirP ??= (async () => {
    const G = glbKarakterOlustur({ ad: 'berfin', mobil }), [, { gltf }] = await Promise.all([G.hazir, glbVeri('berfin', mobil)]);
    const K = {}, dinlenme = {}; G.model.traverse((o) => { if (o.isBone) K[o.name] = o; }); gltf.scene.updateMatrixWorld(true); gltf.scene.traverse((o) => { if (o.isBone) dinlenme[o.name] = o; }); // asıl sahne hiç oynatılmaz: dinlenme duruşu
    const p = pozKur({ model: G.model, K, dinlenme, klipler: gltf.animations }); yuzuBasaBagla(G.model, gltf.scene); grup.add(G.grup); grup.updateMatrixWorld(true);
    G.model.traverse((o) => { if (!o.isSkinnedMesh) return; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.35).applyMatrix4(new THREE.Matrix4().copy(o.matrixWorld).invert().multiply(G.model.matrixWorld)); o.frustumCulled = true; }); // sabit, bol küre: görüş dışında çizilmez, sallarken kesilmez
    G.K = K; await onDerle(G.grup, ctx); poz = p; k = G; ilk = true; return true;
  })().catch((h) => { hazirP = null; tekrar = zaman + 20; console.warn('Berfin yüklenemedi:', h?.message ?? h); return false; }));
  const bosta = (f) => (typeof requestIdleCallback === 'function' ? requestIdleCallback(f, { timeout: 2500 }) : setTimeout(f, 50)); let sirada = false;

  // ---- yürüyüş: noktalar üstünde önündeki yere bakarak gider (köşeler yuvarlanır), son noktada yumuşak durur ----
  let yol = null;
  const yolBitir = (oldu) => { if (!yol) return; const y = yol; yol = null; if (!y.ev) Object.assign(EV, { x: P.x, z: P.z, yon: oldu && y.don != null ? y.don : P.yon }); y.coz?.(oldu); };
  const yolKur = (L, v, ek) => { const p = [{ x: P.x, z: P.z }]; L.forEach((n, i) => { const o = p[p.length - 1]; if (i === L.length - 1 || Math.hypot(n.x - o.x, n.z - o.z) > 0.05) p.push({ x: n.x, z: n.z }); }); return { p, i: 0, v, bek: 0, tak: 0, kalan0: Infinity, var: false, donT: 0, ...ek }; };
  function yuru(noktalar, v = 1.25) {
    yolBitir(false); donuyor = false;
    const L = [].concat(noktalar?.x !== undefined ? [noktalar] : noktalar ?? []).map((n) => (Array.isArray(n) ? { x: n[0], z: n[1], yon: n[2] } : n)).filter((n) => Number.isFinite(n?.x) && Number.isFinite(n.z));
    if (!L.length) return Promise.resolve(true); const s = L[L.length - 1];
    return new Promise((coz) => { yol = yolKur(L, sinir(+v || 1.25, 0.6, 1.9), { don: Number.isFinite(s.yon) ? s.yon : null, coz }); });
  }
  const dur = () => yolBitir(false);
  function yerles(x, z, yon = 0) { yolBitir(false); Object.assign(P, { x, z, yon }); Object.assign(EV, { x, z, yon }); P.y = yuzey(x, z); hiz = donW = itX = itZ = 0; donuyor = false; ilk = yerlesti = true; yerine(); }

  // yakındaki hareketli araçlar (trafik ve oyuncunun arabası)
  const arac = new Map(); let aracT = 0, aracSon = -1;
  function araclariOku(dt) {
    if ((aracT -= dt) > 0) return; const gec = zaman - aracSon, taze = aracSon >= 0 && gec < 1; aracSon = zaman; aracT = 0.2; const goren = new Set();
    const koy = (a, x, z) => { if (Math.hypot(x - P.x, z - P.z) > 45) return; goren.add(a); const e = taze && arac.get(a), vx = e ? (x - e.x) / gec : 0, vz = e ? (z - e.z) / gec : 0, atla = Math.hypot(vx, vz) > 45; arac.set(a, { x, z, vx: atla ? 0 : vx, vz: atla ? 0 : vz }); };
    for (const g of kayitliAraclar()) koy(g, g.matrixWorld.elements[12], g.matrixWorld.elements[14]); const s = ctx.d?.surus; if (s) koy(s, s.x, s.z);
    for (const a of arac.keys()) if (!goren.has(a)) arac.delete(a);
  }
  const ezilir = (x, z) => { for (const a of arac.values()) { const v2 = a.vx * a.vx + a.vz * a.vz; if (v2 < 0.5) continue; const dx = x - a.x, dz = z - a.z, t = sinir((dx * a.vx + dz * a.vz) / v2, 0, 2.6); if (Math.hypot(dx - a.vx * t, dz - a.vz * t) < 2.1) return true; } return false; };
  const ilerlet = (dt) => { P.x += Math.sin(P.yon) * hiz * dt; P.z += Math.cos(P.yon) * hiz * dt; };

  function yolSur(dt, oyuncu) {
    const Y = yol, p = Y.p, n = p.length - 1, izd = (i) => { const a = p[i], b = p[i + 1], x = b.x - a.x, z = b.z - a.z; return ((P.x - a.x) * x + (P.z - a.z) * z) / (x * x + z * z || 1e-6); };
    while (Y.i < n - 1 && (izd(Y.i) > 0.999 || Math.hypot(P.x - p[Y.i + 1].x, P.z - p[Y.i + 1].z) < 0.3)) Y.i++; // izdüşüm yalnız ileri gider
    const u = sinir(izd(Y.i), 0, 1), uc = p[n]; let kalan;
    if (Y.i === n - 1) kalan = Math.hypot(uc.x - P.x, uc.z - P.z); else { kalan = Math.hypot(p[Y.i + 1].x - p[Y.i].x, p[Y.i + 1].z - p[Y.i].z) * (1 - u); for (let i = Y.i + 1; i < n; i++) kalan += Math.hypot(p[i + 1].x - p[i].x, p[i + 1].z - p[i].z); }
    let il = 0.75, i = Y.i, q = u, hx = uc.x, hz = uc.z; for (; i < n; i++, q = 0) { const s = Math.hypot(p[i + 1].x - p[i].x, p[i + 1].z - p[i].z), r = s * (1 - q); if (il <= r) { q += il / (s || 1e-6); hx = p[i].x + (p[i + 1].x - p[i].x) * q; hz = p[i].z + (p[i + 1].z - p[i].z) * q; break; } il -= r; } // önündeki nokta: 0,75 m ileride
    if (kalan <= Math.max(0.05, (hiz * hiz) / (2 * DURMA) + 0.01) && Y.i === n - 1) { // son adımlar: tam noktada durur
      hiz = Math.max(0, hiz - Math.min(6, (hiz * hiz) / (2 * Math.max(0.02, kalan))) * dt); donW = yak(donW, 0, 12, dt); if (hiz < 0.06) { hiz = 0; Y.var = true; }
      ilerlet(dt); return { girdi: false, hedef: 0, fark: 0, kalan };
    }
    // araç gelirse bekler (zaten önündeyse beklemez, geçer); önünde oyuncu duruyorsa biraz bekler, sonra yürür (canliIt oyuncuyu yana iter)
    araclariOku(dt); const sx = Math.sin(P.yon), cz = Math.cos(P.yon), ox = (oyuncu?.x ?? 1e9) - P.x, oz = (oyuncu?.z ?? 1e9) - P.z, onde = ox * sx + oz * cz;
    const engel = (Y.bek < 14 && ezilir(P.x + sx * 1.3, P.z + cz * 1.3) && !ezilir(P.x, P.z)) || (ctx.kip?.aktifAd === 'yaya' && Y.bek < 2.2 && onde > 0 && onde < 0.95 && Math.abs(ox * cz - oz * sx) < 0.45);
    if (engel) Y.bek += dt; else if (hiz > 0.5) Y.bek = Math.max(0, Y.bek - dt * 0.4); const istenen = engel ? 0 : Y.v;
    // önce dön, sonra yürü (kipler/yaya.js ile aynı düzen, biraz yumuşak)
    const hy = Math.atan2(hx - P.x, hz - P.z), dH = istenen || hiz > 0.1 ? sinir(aciFark(hy, P.yon) * 6, -DONUS[0], DONUS[0]) : 0; donW += sinir(dH - donW, -DONUS[1] * dt, DONUS[1] * dt); P.yon += donW * dt;
    const fark = aciFark(hy, P.yon), bas = 0.2 - 0.5 * sinir((hiz - 0.4) / 0.8, 0, 1), hv = istenen * sinir((Math.cos(fark) - bas) / (1 - bas), 0, 1) * sinir(kalan / 0.5, 0.45, 1); hiz += sinir(hv - hiz, -DURMA * 1.6 * dt, IVME * dt); if (hiz < 0.02 && !istenen) hiz = 0; ilerlet(dt);
    if (!engel) { if (kalan < Y.kalan0 - 0.05) { Y.kalan0 = kalan; Y.tak = 0; } else if ((Y.tak += dt) > 6) Y.var = true; } // nokta ulaşılmaz çıktı: söz askıda kalmasın
    return { girdi: istenen > 0, hedef: istenen, fark, kalan: 0 };
  }

  // ---- arabanın önünde kalırsa yana çekilir, araba gidince yerine yürür (canli-engel.js). Duran araba itmez: kapısına yürüyüp yanında bekleyebilir ----
  let itX = 0, itZ = 0, itT = -9, ax = 0, az = 0, at = -1, av = 0;
  const kaydir = (dx, dz) => { const x = P.x + dx, z = P.z + dz; if ((!yol && Math.hypot(x - EV.x, z - EV.z) > 3) || ctx.d?.dizin?.icinde(x, z) || (zemin.engelMi?.(x, z) && !zemin.engelMi(P.x, P.z))) return false; P.x = x; P.z = z; itX += dx; itZ += dz; itT = zaman; return true; };
  const kaynakSil = canliKaynagiEkle((x, z, R, cb) => {
    if (!acik || !yerlesti || Math.abs(P.x - x) > R || Math.abs(P.z - z) > R) return;
    if (R > 10) { const g = zaman - at; if (g > 0.01) { av = g < 0.5 ? Math.hypot(x - ax, z - az) / g : 0; ax = x; az = z; at = zaman; } if (av < 0.6) return; }
    cb(P.x, P.z, 0.26, kaydir);
  });

  // ---- dururken: yaklaşan oyuncuya döner, uzaklaşınca bekleme yönüne; adımları hareket motoru atar ----
  const DURAN = { girdi: false, hedef: 0, fark: 0, kalan: 0 };
  function dururken(dt, oyuncu, yer) {
    if (Math.hypot(itX, itZ) > 0.0005) { hiz = yak(hiz, Math.min(2.4, Math.hypot(itX, itZ) / dt), 12, dt); P.yon += sinir(aciFark(Math.atan2(itX, itZ), P.yon), -5 * dt, 5 * dt); itX = itZ = 0; return { girdi: true, hedef: hiz, fark: 0, kalan: 0 }; } // çekilirken gittiği yöne döner, adım atar
    hiz = Math.max(0, hiz - 5 * dt);
    if (zaman - itT > 1.6 && Math.hypot(P.x - EV.x, P.z - EV.z) > 0.35) { araclariOku(dt); if (!ezilir(EV.x, EV.z)) { yol = yolKur([EV], 1.1, { don: EV.yon, ev: true }); return DURAN; } }
    const d = oyuncu ? Math.hypot(oyuncu.x - P.x, oyuncu.z - P.z) : 1e9; yakinda = d < (yakinda ? DON[1] : DON[0]); let hy = EV.yon, esik = 0.16; if (yer && yakinda && Math.hypot(yer.x - oyuncu.x, yer.z - oyuncu.z) < 1.2) yer = null; // bakması istenen yer oyuncunun kendisi: yine gövdesiyle döner
    if (yer) { hy = Math.atan2(yer.x - P.x, yer.z - P.z); esik = 1.2; } else if (yakinda && d > 0.3) { hy = Math.atan2(oyuncu.x - P.x, oyuncu.z - P.z); esik = 0.55; } // esik: yalnız boynu yetmezse döner
    const fark = aciFark(hy, P.yon); if (!donuyor && Math.abs(fark) > esik) donuyor = true; else if (donuyor && Math.abs(fark) < 0.05 && Math.abs(donW) < 0.15) donuyor = false;
    donW += sinir((donuyor ? sinir(fark * 3, -1.9, 1.9) : 0) - donW, -7 * dt, 7 * dt); P.yon += donW * dt; return DURAN;
  }

  // ---- bakış, el, söz ----
  const bakD = new THREE.Vector3(), hedef = new THREE.Vector3(); let bakVar = false, bakW = 0, sallaA = false, salT = 0, sev = 0, sevT = -99, sabitT = 0, duygu = null, soz = -9;
  function bak(x, y, z) { if (x?.isVector3) { z = x.z; y = x.y; x = x.x; } bakVar = Number.isFinite(x) && Number.isFinite(z); if (bakVar) bakD.set(x, Number.isFinite(y) ? y : P.y + 1.45, z); }
  function salla(a) { sallaA = !!a; if (a) salT = 0; else poz?.sallaBitir(); }
  function konus(s = 0, d = null) { s = sinir(+s || 0, 0, 1); if (Math.abs(s - sev) > 0.002) sabitT = zaman; sev = s; sevT = zaman; duygu = d ?? null; }
  function seviyeAl() { if (sev <= 0.02 || zaman - sevT > 15) return 0; soz = zaman; return zaman - sabitT > 0.25 ? heceler(zaman) * (0.55 + 0.45 * sev) : sev; } // hep aynı sayı geliyorsa çağıran yalnız "konuşuyor" diyor

  function guncelle(dt, oyuncu) {
    if (!(dt > 0)) return; dt = Math.min(dt, 0.1); zaman += dt; oyuncu ??= ctx.kamera?.position ?? null;
    uzak = oyuncu ? Math.hypot(oyuncu.x - P.x, oyuncu.z - P.z) : Infinity;
    if (!hazirP && !sirada && yerlesti && uzak < YUKLE && zaman >= tekrar) { sirada = true; bosta(() => { sirada = false; hazirla(); }); }
    if (!yerlesti || (!acik && !yol)) { grup.visible = false; return; }
    const px = P.x, pz = P.z; let g = DURAN; // yer ve yön: model inmemiş ya da uzaksa da ilerler
    if (yol?.var) { // vardı: istenen yöne döner, sonra sözü tutar
      const f = yol.don == null ? 0 : aciFark(yol.don, P.yon); yol.donT += dt; donW += sinir(sinir(f * 3.5, -1.9, 1.9) - donW, -8 * dt, 8 * dt); P.yon += donW * dt; hiz = 0; if (Math.abs(f) < 0.06 || yol.donT > 4) { donW = 0; yolBitir(true); }
    } else if (yol) { g = yolSur(dt, oyuncu); itX = itZ = 0; } else g = dururken(dt, oyuncu, bakVar ? bakD : null);
    P.yon = aciFark(P.yon, 0); P.y += (yuzey(P.x, P.z) - P.y) * Math.min(1, dt * 18); yerine();

    const v = seviyeAl(), konusuyor = zaman - soz < 0.45, gorunur = acik && !!k && uzak < GORUS; if (gorunur && !grup.visible) ilk = true; grup.visible = gorunur; if (!gorunur) return;
    birikim += dt; const ara = uzak > 90 ? 3 : uzak > 45 ? 2 : 1; if (!ilk && (say = (say + 1) % ara) !== 0) return; const e = Math.min(0.1, birikim); birikim = 0; // uzakta iki ya da üç karede bir
    grup.position.multiplyScalar(S1); grup.scale.setScalar(1); // buradan yerine() satırına kadar her uzunluk model ölçüsünde
    if (ilk) for (let i = 0; i < 3; i++) k.animasyon(1 / 60, { hiz: 0, zeminY: zeminM });
    k.animasyon(e, { zeminY: zeminM, girdi: g.girdi, fark: g.fark, hedef: g.hedef * S1, kalan: g.kalan * S1, hiz: hiz > 0 ? Math.min(hiz, Math.hypot(P.x - px, P.z - pz) / dt + 0.02) * S1 : 0 });
    // bakış: belli yer > yakındaki oyuncu; yürürken çoğunlukla önü
    let bw = 0; if (bakVar) { hedef.copy(bakD); bw = 1; } else if (oyuncu && uzak > 0.4 && uzak < IZLE) { hedef.set(oyuncu.x, (Number.isFinite(oyuncu.y) ? oyuncu.y : P.y) + (/^(yaya|konusma)$/.test(ctx.kip?.aktifAd ?? 'yaya') ? 1.62 : 1.2), oyuncu.z); bw = hiz > 0.4 && !konusuyor ? 0.25 : 1; } if (bw) hedef.multiplyScalar(S1);
    bakW = ilk ? bw : yak(bakW, bw, 3, e); const onYon = oyuncu ? aciFark(Math.atan2(oyuncu.x - P.x, oyuncu.z - P.z), P.yon) : 0;
    // el sallama: ara ara; yanına gelince, yürürken ve konuşurken durur
    const salar = sallaA && !konusuyor && hiz < 0.2 && uzak > 2.6 && uzak < 130 && Math.abs(onYon) < 1.9;
    if (!salar) { poz.sallaBitir(); salT = Math.max(salT, 0.8); } else if (poz.SAL.t < 0 && (salT -= e) <= 0) { poz.sallaBasla(yum((uzak - 8) / 22)); salT = 3.8 + Math.random() * 3.2; }
    poz.uygula(e, { hiz, hedef: bakW > 0.002 ? hedef : null, bakW, onYon, seviye: v, konusuyor, duygu, gulum: poz.salW > 0.3 ? 0.62 : konusuyor ? 0.12 : uzak < 12 ? 0.3 : 0.1, esya, ilk }); ilk = false; yerine(); grup.updateMatrixWorld(true);
  }

  function tasi(nesne) { if (esya) { esya.clear(); esya.removeFromParent(); esya = null; } if (nesne) { esya = new THREE.Group(); esya.scale.setScalar(S1); esya.add(nesne); grup.add(esya); } } // kap: eşya kendi boyunda kalır
  function birak() { yolBitir(false); bakVar = sallaA = acik = grup.visible = false; if (poz) poz.SAL.t = -1; sev = 0; duygu = null; }
  function bas(v = new THREE.Vector3()) { if (!k || !grup.visible) return v.set(P.x, P.y + 1.62 * OLCEK, P.z); dunyaKonum(k.K.head, v); v.y += 0.08 * OLCEK; return v; }

  return {
    grup, hazirla, yerles, yuru, dur, bak, salla, konus, tasi, guncelle, bas, birak,
    goster(a = true) { acik = !!a; if (!acik) grup.visible = false; },
    sil() { birak(); kaynakSil(); tasi(null); k?.birak(); grup.removeFromParent(); },
    get konum() { return { x: P.x, y: P.y, z: P.z, yon: P.yon, yuruyor: !!yol && !yol.ev, uzak }; },
    get hazir() { return !!k; },
    get deneme() { return { k, poz, hiz, donW, yol, EV, arac }; }, // yalnız araclar/berfin-govde-dene.mjs
  };
}
