// Boks duruşu, vuruşlar, darbe alma, diz çökme (kodla; klip yok). glb-karakter.js hareketMotoru her karenin sonunda çağırır.
//   boksKur({ kemik, model, yumruk }) → uygula(dt, b, kare) → bool (iskelete dokunduysa true)
//     Kurulurken model dinlenme duruşunda olmalı. b: boks-mac.js boksor() nesnesi ya da null (boks yok).
//     kare: { ex, ey, ez, kok, mq, olcek, zeminY } modelin dünya eksenleri, tabanı ve dönüşü.
//   b yokken ve duruş söndükten sonra hiçbir kemiğe dokunmaz (yürüme, koşu, geçiş klipleri aynen kalır).
// Güç yerden gelir: arka ayak parmak ucunda döner → kalça → göğüs → omuz → kol; her halka öncekinden biraz geç başlar, temasta
// kısa durur, sonra kol geri toplanır. Öbür el hep çenenin yanında kalır.
// Ayaklar dünyada sabit durur (ayak ucu ekleminden): yer değiştirme, duruşa giriş ve çıkış gerçek adımlarla olur, ayak kaymaz.
// Her kemiğe dünya dönüşü verilir; duruşa giriş ve çıkışta klipteki yerel dönüşle G ağırlığında karışır.
import * as THREE from './lib/three.module.js';
import { ikiKemikIK } from './iskelet-ik.js';
import { VURUS } from './boks-mac.js';

const { clamp } = THREE.MathUtils;
const S = (t, a, b) => { if (b <= a) return t >= b ? 1 : 0; const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const kisa = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Gövde açıları (radyan; duruşa eklenen fark). kalca/gogus: + gövdenin sol yanı geri. kur: hazırlıktaki (kurulma) karşılığı
const GOVDE = {
  ld: { kalca: -0.1, gogus: -0.26, kurKalca: 0.05, kurGogus: 0.1, ileri: 0.055, egim: 0.05, on: 0, arka: 0.15, omuz: 0.06, cok: 0, kurCok: 0.01, yat: 0, kurYat: 0 },
  rd: { kalca: 0.62, gogus: 1.02, kurKalca: -0.1, kurGogus: -0.2, ileri: 0.08, egim: 0.08, on: 0, arka: 1, omuz: 0.065, cok: 0.015, kurCok: 0.02, yat: 0.04, kurYat: -0.03 },
  lk: { kalca: -0.4, gogus: -0.56, kurKalca: 0.2, kurGogus: 0.36, ileri: 0.03, egim: 0.03, on: 1, arka: 0, omuz: 0.045, cok: 0.015, kurCok: 0.03, yat: -0.03, kurYat: 0.08 },
  rk: { kalca: 0.6, gogus: 0.98, kurKalca: -0.12, kurGogus: -0.26, ileri: 0.05, egim: 0.05, on: 0, arka: 1, omuz: 0.045, cok: 0.015, kurCok: 0.03, yat: 0.03, kurYat: -0.08 },
  la: { kalca: -0.26, gogus: -0.34, kurKalca: 0.18, kurGogus: 0.28, ileri: 0.03, egim: -0.03, on: 0.7, arka: 0, omuz: 0.04, cok: -0.03, kurCok: 0.075, yat: -0.02, kurYat: 0.14 },
  ra: { kalca: 0.52, gogus: 0.82, kurKalca: -0.12, kurGogus: -0.24, ileri: 0.05, egim: -0.02, on: 0, arka: 0.9, omuz: 0.045, cok: -0.03, kurCok: 0.08, yat: 0.02, kurYat: -0.14 },
};
const DURUS = { kalca: -0.42, gogus: -0.62, egim: 0.1, cok: 0.078 };                       // sol ayak ve sol omuz önde
const AYAK = [{ x: 0.12, z: 0.27, yaw: -0.22, p: 0.05 }, { x: -0.15, z: -0.16, yaw: -0.82, p: 0.3 }]; // ayak ucu ekleminin yeri: sol önde, sağın topuğu kalkık
const ELDIVEN = 0.082;        // el bileğinden eldivenin ortasına
export const ELDIVEN_R = 0.074; // eldivenin vuran yüzü ortasından bu kadar önde
const TEKME_PAY = 0.22;       // tekmede ayak bileğinden nişana (gövdenin ortası): taban payı + gövdenin yarı kalınlığı

export function boksKur({ kemik, model, yumruk }) {
  const B = kemik, gerek = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'];
  for (const y of ['l', 'r']) for (const a of ['clavicle_', 'upperarm_', 'lowerarm_', 'hand_', 'middle_01_', 'index_01_', 'pinky_01_', 'thigh_', 'calf_', 'foot_', 'ball_']) gerek.push(a + y);
  if (gerek.some((a) => !B[a])) return null;

  // ---- dinlenme ölçüleri (model uzayı, ölçeksiz) ----
  model.updateMatrixWorld(true);
  const ters = new THREE.Matrix4().copy(model.matrixWorld).invert(), m4 = new THREE.Matrix4(), P0 = {}, Q0 = {}, s0 = V();
  for (const a of gerek) { P0[a] = V(); Q0[a] = Q(); m4.multiplyMatrices(ters, B[a].matrixWorld).decompose(P0[a], Q0[a], s0); }
  if (P0.upperarm_l.x < 0) return null; // iskeletin solu +x olmalı (bütün karakterlerde öyle)
  const taban = 1.762, boyK = (P0.neck_01.y / 1.5), birim = (P0.calf_l.distanceTo(P0.thigh_l) + P0.calf_l.distanceTo(P0.foot_l)) / 0.8; // bacak boyu oranı
  const kafa0 = V().set(0, taban - 0.115 - P0.head.y, 0.022); // baş kemiğinden kafanın ortasına
  // ikinci eksenli dik çerçeve: a birincil yön, b ikincil
  const cx = V(), cy = V(), cz = V();
  const cerceve = (a, b, q) => { cx.copy(a).normalize(); cz.crossVectors(cx, b).normalize(); cy.crossVectors(cz, cx); return q.setFromRotationMatrix(m4.makeBasis(cx, cy, cz)); };
  const kollar = ['l', 'r'].map((y) => {
    const u = V().subVectors(P0['lowerarm_' + y], P0['upperarm_' + y]), l = V().subVectors(P0['hand_' + y], P0['lowerarm_' + y]), n = V().crossVectors(u, l).normalize();
    const el = V().subVectors(P0['middle_01_' + y], P0['hand_' + y]), avuc = V().crossVectors(V().subVectors(P0['index_01_' + y], P0['hand_' + y]), V().subVectors(P0['pinky_01_' + y], P0['hand_' + y])).normalize();
    if (y === 'r') avuc.negate(); // avucun baktığı yön (A duruşunda gövdeye ve geriye)
    if (avuc.x * (y === 'l' ? 1 : -1) > 0) avuc.negate();
    const uT = cerceve(u, n, Q()).invert().multiply(Q0['upperarm_' + y]), lT = cerceve(l, n, Q()).invert().multiply(Q0['lowerarm_' + y]), eT = cerceve(el, avuc, Q()).invert().multiply(Q0['hand_' + y]);
    // dirsek bükümüne göre avucun doğal yönü: ön kol çerçevesinde
    const dogal = avuc.clone().applyQuaternion(cerceve(l, n, Q()).invert());
    return { y, yan: y === 'l' ? 1 : -1, la: u.length(), lb: l.length(), kopru: B['clavicle_' + y], ust: B['upperarm_' + y], alt: B['lowerarm_' + y], el: B['hand_' + y], uT, lT, eT, dogal: Math.atan2(dogal.z, dogal.y), hedef: V(), omuz: V() };
  });
  const bacaklar = ['l', 'r'].map((y, i) => {
    const kalca = P0['thigh_' + y], diz = P0['calf_' + y], bilek = P0['foot_' + y], uc = P0['ball_' + y];
    const f0 = Math.atan2(uc.x - bilek.x, uc.z - bilek.z), kutup = V().set(Math.sin(f0), 0, Math.cos(f0));
    const d = V().subVectors(bilek, kalca).normalize(), n = V().crossVectors(d, kutup).negate().normalize(), u = V().subVectors(diz, kalca), l = V().subVectors(bilek, diz);
    const geri = Q().setFromAxisAngle(Y, -f0), cBas = Q().copy(Q0['foot_' + y]).premultiply(geri), cUc = Q().copy(Q0['ball_' + y]).premultiply(geri);
    return {
      y, i, la: u.length(), lb: l.length(), ust: B['thigh_' + y], alt: B['calf_' + y], ayak: B['foot_' + y], uc: B['ball_' + y], ucY: uc.y,
      uT: cerceve(u, n, Q()).invert().multiply(Q0['thigh_' + y]), lT: cerceve(l, n, Q()).invert().multiply(Q0['calf_' + y]),
      cBas, cUc, bagil: Q().copy(Q0['calf_' + y]).invert().multiply(Q0['foot_' + y]), ofs: V().subVectors(bilek, uc).applyQuaternion(geri),
      x: 0, z: 0, yaw: 0, w: 0, t: 0, x0: 0, z0: 0, yaw0: 0, w0: 0, hx: 0, hz: 0, hYaw: 0, hW: 1, sure: 0.18, kalk: 0, // yerdeki ayak ve adımı
      klipBilek: V(), klipUc: V(), klipQ: Q(), klipDiz: V(), hedef: V(), don: Q(),
    };
  });
  const parmak = [...yumruk];
  const sirali = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head', ...['l', 'r'].flatMap((y) => ['clavicle_', 'upperarm_', 'lowerarm_', 'hand_', 'thigh_', 'calf_', 'foot_', 'ball_'].map((a) => a + y))];
  const kemikler = sirali.map((a) => B[a]), klipler = kemikler.map(() => Q()), klip = new Map(kemikler.map((b, i) => [b, klipler[i]]));

  // ---- geçici nesneler (her karede çöp üretilmez) ----
  const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), pp = V(), ps = V(), kafa = V(), gogusQ = Q();
  let ex, ey, ez, kok, mq, olcek = 1;
  const M = (x, y, z, h) => h.copy(kok).addScaledVector(ex, x * olcek).addScaledVector(ey, y * olcek).addScaledVector(ez, z * olcek);
  const matris = (b) => { b.updateMatrix(); b.matrixWorld.multiplyMatrices(b.parent.matrixWorld, b.matrix); };
  const yer = (b, h) => h.setFromMatrixPosition(b.matrixWorld);
  const eklem = (b, h) => h.copy(b.position).applyMatrix4(b.parent.matrixWorld); // üst kemiği az önce dönen eklemin yeri
  const ustDon = (b, h) => { b.parent.matrixWorld.decompose(pp, h, ps); return h; };
  // kemiğe dünya dönüşü ver (w: klipteki yerel dönüşle karışım)
  const donus = (b, q, w) => { ustDon(b, q3).invert().multiply(q); if (w < 0.9995) b.quaternion.copy(klip.get(b)).slerp(q3, w); else b.quaternion.copy(q3); matris(b); };
  // model çerçevesinde yaw (y), pitch (x: + öne), roll (z: + sağa) → dünya; dinlenme dönüşünün üstüne
  const egik = (yaw, pitch, roll, q) => q.copy(mq).multiply(q2.setFromAxisAngle(Y, yaw)).multiply(q2.setFromAxisAngle(X, pitch)).multiply(q2.setFromAxisAngle(Z, roll));

  // ---- durum ----
  let G = 0, gT = 0, K = 0, yorgun = 0, faz = 0, sek = 0, acik = false, kacYum = 0;
  const poz = { selam: 0, zafer: 0, pes: 0, dinlen: 0 };
  const yay = { bp: 0, by: 0, br: 0, gp: 0, gy: 0, geri: 0 }, hizY = { bp: 0, by: 0, br: 0, gp: 0, gy: 0, geri: 0 };
  const kn = { kalca: 0, gogus: 0, ileri: 0, egim: 0, on: 0, arka: 0, cok: 0, yat: 0 };
  const kol = [0, 1].map(() => ({ kur: 0, git: 0, omuz: 0, ad: null, eksik: 0, hamle: 0 }));
  const tk = { w: 0, git: 0, tasi: 0, ad: 'tekme', al: V(), uz: 0.86 }; // uz: ayak bileğinin varacağı ileri uzaklık (nişan varsa rakibin gövdesinin önü)
  let kokX = 0, kokZ = 0, hizX = 0, hizZ = 0;

  const _avuc = V(), kalcaH = V(), kalcaKlip = V();
  const pelvisKoy = () => { B.pelvis.position.copy(v2.copy(kalcaH).applyMatrix4(m4.copy(B.pelvis.parent.matrixWorld).invert())); };
  // vuruşun gövde ve kol kanalları
  function kanallar(b) {
    for (const k in kn) kn[k] = 0;
    tk.w = tk.git = tk.tasi = 0;
    for (let i = 0; i < 2; i++) {
      const a = b?.eylem[i ? 'r' : 'l'], c = kol[i]; c.kur = c.git = c.omuz = c.hamle = 0; c.ad = null;
      if (!a) { c.eksik = 0; continue; }
      const W = VURUS[a.ad], g = GOVDE[a.ad], t = a.t, geri = W.s - W.d;
      const kur = S(t, -a.hz, -0.15 * a.hz) * (1 - S(t, 0, W.v * 0.8));
      const kalca = S(t, 0, W.v * 0.72) * (1 - S(t, W.d, W.d + geri * 0.92)), gogus = S(t, W.v * 0.14, W.v * 0.92) * (1 - S(t, W.d, W.d + geri * 0.85));
      c.omuz = S(t, W.v * 0.35, W.v) * (1 - S(t, W.d, W.d + geri * 0.7)) * g.omuz;
      const k0 = W.v * 0.2;
      c.git = t <= k0 ? 0 : t < W.v ? Math.pow((t - k0) / (W.v - k0), 1.65) : t < W.d ? 1 : 1 - S(t, W.d, W.s * 0.97);
      c.kur = kur; c.ad = a.ad;
      kn.kalca += kalca * g.kalca + kur * g.kurKalca; kn.gogus += gogus * g.gogus + kur * g.kurGogus;
      c.hamle = c.eksik * kalca; kn.ileri += kalca * g.ileri + c.hamle - kur * 0.025; kn.egim += gogus * g.egim; kn.cok += gogus * g.cok + kur * g.kurCok; kn.yat += gogus * g.yat + kur * g.kurYat;
      kn.on = Math.max(kn.on, kalca * g.on); kn.arka = Math.max(kn.arka, kalca * g.arka);
    }
    const a = b?.eylem.t;
    if (a) { // tekme: ağırlık öndeki ayağa geçer, diz çekilir, ayak uzanır, diz geri toplanır, ayak yerine iner
      const W = VURUS[a.ad], t = a.t;
      tk.ad = a.ad; tk.w = S(t, -a.hz, W.v * 0.45) * (1 - S(t, W.d + 0.1, W.s)); // gövdenin yatışı
      tk.tasi = S(t, 0, W.v * 0.55) * (1 - S(t, W.d + 0.12, W.s * 0.98));             // ayağın yerden kalkışı
      tk.git = t < W.v * 0.5 ? 0 : t < W.v ? Math.pow((t - W.v * 0.5) / (W.v * 0.5), 1.4) : t < W.d ? 1 : 1 - S(t, W.d, W.d + 0.17);
    }
  }

  function yaylar(b, dt) {
    if (b) while (b.darbeler.length) {
      const d = b.darbeler.shift(), g = d.guc;
      if (d.blok) { hizY.gp -= 1.1 * g; hizY.geri -= 0.35 * g; hizY.gy += 0.8 * g * d.yon; continue; }
      if (d.tur === 'direkt') { hizY.bp -= 6.5 * g; hizY.by += 1.4 * g * d.yon; }
      else if (d.tur === 'krose') { hizY.by += 6 * g * d.yon; hizY.br -= 3 * g * d.yon; hizY.bp -= 1.6 * g; }
      else if (d.tur === 'aparkat') hizY.bp -= 8 * g;
      else { hizY.gp += 3.2 * g; hizY.geri -= 0.9 * g; } // tekme gövdeye: öne kapanır
      hizY.gp -= 2 * g * (d.tur === 'tekme' ? 0 : 1); hizY.gy += 1.6 * g * d.yon; hizY.geri -= 0.5 * g;
    }
    const n = Math.max(1, Math.ceil(dt / 0.012)), h = dt / n;
    for (let i = 0; i < n; i++) for (const k in yay) { hizY[k] += (-(k[0] === 'g' ? 95 : 130) * yay[k] - (k[0] === 'g' ? 12 : 13) * hizY[k]) * h; yay[k] += hizY[k] * h; }
    yay.bp = clamp(yay.bp, -0.5, 0.3); yay.by = clamp(yay.by, -0.55, 0.55); yay.br = clamp(yay.br, -0.3, 0.3); yay.gp = clamp(yay.gp, -0.22, 0.3); yay.gy = clamp(yay.gy, -0.25, 0.25); yay.geri = clamp(yay.geri, -0.06, 0.03);
  }

  // ---- ayaklar: yerde duran ayak ucu (dünya) ve adım ----
  function adimBaslat(f, x, z, yaw, w, sure, kalk) { f.x0 = f.x; f.z0 = f.z; f.yaw0 = f.yaw; f.w0 = f.w; f.hx = x; f.hz = z; f.hYaw = yaw; f.hW = w; f.t = 1e-4; f.sure = sure; f.kalk = kalk; }
  function ayaklarGuncelle(b, dt, yon, hiz) {
    const v = Math.hypot(hizX, hizZ), D = poz.pes, tekmede = tk.tasi > 0.001;
    let havada = bacaklar.some((f) => f.t > 0) || tekmede, secim = null, enBuyuk = 0;
    for (const f of bacaklar) {
      const A = AYAK[f.i], pes = f.i ? 1 : 0; // diz çökerken sağ ayak geriye, sol ayak öne
      const ax = (A.x + D * (f.i ? 0.03 : 0.02)) * birim, az = (A.z + D * (pes ? -0.3 : 0.18)) * birim;
      f.tx = kok.x + ex.x * ax + ez.x * az; f.tz = kok.z + ex.z * ax + ez.z * az; f.tyaw = yon + A.yaw * (1 - 0.6 * D);
      if (!b) { f.tx = f.klipUc.x; f.tz = f.klipUc.z; f.tyaw = f.klipYaw; } // çıkış: klipteki yerine basar
      if (f.t > 0) continue;
      if (tekmede && f.i) continue;
      const e = Math.hypot(f.tx - f.x, f.tz - f.z), ey2 = Math.abs(kisa(f.tyaw - f.yaw));
      let hata = e + ey2 * 0.14;
      if (v > 0.05) hata += 0.35 * Math.max(0, ((f.tx - f.x) * hizX + (f.tz - f.z) * hizZ) / v); // gidilen yöndeki ayak önce
      const gerekli = b ? (f.w < 0.99 || e > (v > 0.12 ? 0.075 : 0.045) || ey2 > 0.3) : f.w > 0.001;
      if (b && f.w < 0.99) hata += 1; // duruşa girişte henüz basmamış ayak önce
      if (gerekli && hata > enBuyuk) { enBuyuk = hata; secim = f; }
    }
    const donen = kn.on > 0.25 || kn.arka > 0.25;
    if (!b && hiz > 0.45) { for (const f of bacaklar) { f.t = 0; f.w = Math.max(0, f.w - dt / 0.16); } havada = true; } // hemen yürüyorsa bacaklar klibe bırakılır
    if (secim && !havada && (!donen || enBuyuk > 0.22)) {
      const f = secim, sure = v > 0.12 ? 0.16 : 0.2, on = Math.min(0.16, v * (sure + 0.07)), L = v > 1e-3 ? on / v : 0;
      adimBaslat(f, f.tx + hizX * L * (b ? 1 : 0), f.tz + hizZ * L * (b ? 1 : 0), f.tyaw, b ? 1 : 0, sure, 0.03 + Math.min(0.03, enBuyuk * 0.08));
    }
    for (const f of bacaklar) {
      if (f.t > 0) {
        f.t += dt; const k = Math.min(1, f.t / f.sure), e = k * k * (3 - 2 * k);
        if (!b) { f.hx = f.klipUc.x; f.hz = f.klipUc.z; f.hYaw = f.klipYaw; }
        f.x = f.x0 + (f.hx - f.x0) * e; f.z = f.z0 + (f.hz - f.z0) * e; f.yaw = f.yaw0 + kisa(f.hYaw - f.yaw0) * e; f.w = f.w0 + (f.hW - f.w0) * e; f.yuk = f.kalk * Math.sin(Math.PI * k);
        if (k >= 1) { f.t = 0; f.yuk = 0; }
      } else f.yuk = 0;
    }
  }
  const adimda = () => bacaklar[0].t > 0 || bacaklar[1].t > 0;

  // ---- kol: eldivenin ortası hedefe, dirsek kutup yanına, avuç verilen yöne ----
  const _d = V(), _k = V(), _E = V(), _u = V(), _l = V(), _n = V();
  function kolCoz(c, hedef, kutup, avuc, w) {
    eklem(c.ust, _E); const la = c.la * olcek, lb = (c.lb + ELDIVEN) * olcek;
    _d.subVectors(hedef, _E); let d = _d.length(); if (d < 1e-5) return; _d.multiplyScalar(1 / d);
    d = clamp(d, Math.abs(la - lb) + 0.02, (la + lb) * 0.993);
    _k.copy(kutup).addScaledVector(_d, -kutup.dot(_d)); if (_k.lengthSq() < 1e-8) _k.copy(ey).negate().addScaledVector(_d, _d.y); _k.normalize();
    const cA = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sA = Math.sqrt(1 - cA * cA);
    _u.copy(_d).multiplyScalar(cA).addScaledVector(_k, sA);                                    // üst kol yönü
    _l.copy(_d).multiplyScalar(d).addScaledVector(_u, -la).normalize();                        // ön kol yönü
    _n.crossVectors(_d, _k).negate().normalize();                                              // dirsek ekseni
    cerceve(_u, _n, q1).multiply(c.uT); donus(c.ust, q1, w);
    // ön kolun kendi ekseninde dönüşü: avucun doğal yönünden istenen yöne olan burulmanın yarısı ön kola, kalanı bileğe
    cerceve(_l, _n, q1); v5.copy(avuc).applyQuaternion(q2.copy(q1).invert());
    const bur = clamp(kisa(Math.atan2(v5.z, v5.y) - c.dogal), -1.9, 1.9);
    q1.multiply(q2.setFromAxisAngle(X, bur * 0.55)).multiply(c.lT); donus(c.alt, q1, w);
    cerceve(_l, avuc, q1).multiply(c.eT); donus(c.el, q1, w);
    c.bur = bur;
  }

  function uygula(dt, b, kare) {
    if (!b && !acik) { if (!kare.yumruk) return false; for (let i = 0; i < parmak.length; i++) { parmak[i][0].quaternion.copy(parmak[i][1]); matris(parmak[i][0]); } return true; } // salonda yürürken yalnız eldivenin içindeki parmaklar
    ({ ex, ey, ez, kok, mq, olcek } = kare);
    const yk = (k) => 1 - Math.exp(-k * dt), yon = Math.atan2(ez.x, ez.z), hiz = kare.hiz ?? 0;
    // --- klipteki duruş (karışım ve çıkış için) ---
    for (let i = 0; i < kemikler.length; i++) klipler[i].copy(kemikler[i].quaternion);
    yer(B.pelvis, kalcaKlip);
    for (const f of bacaklar) {
      yer(f.ayak, f.klipBilek); yer(f.uc, f.klipUc); f.ayak.matrixWorld.decompose(pp, f.klipQ, ps);
      yer(f.ust, v1); yer(f.alt, v2); v3.subVectors(f.klipBilek, v1).normalize(); f.klipDiz.subVectors(v2, v1); f.klipDiz.addScaledVector(v3, -f.klipDiz.dot(v3)).addScaledVector(ez, 0.02).normalize();
      f.klipYaw = Math.atan2(f.klipUc.x - f.klipBilek.x, f.klipUc.z - f.klipBilek.z);
    }
    if (!acik) { // ilk kare: ayaklar klipteki yerinde
      acik = true; G = gT = K = yorgun = kacYum = 0; hizX = hizZ = 0; for (const k in poz) poz[k] = 0; for (const k in yay) yay[k] = hizY[k] = 0;
      for (const f of bacaklar) { f.x = f.klipUc.x; f.z = f.klipUc.z; f.yaw = f.klipYaw; f.w = 0; f.t = 0; f.yuk = 0; }
      kokX = kok.x; kokZ = kok.z;
    }
    { // kökün hızı (adımı gidilen yere atmak için); ışınlanmada ayaklar yeni yere konur
      const dx = kok.x - kokX, dz = kok.z - kokZ; kokX = kok.x; kokZ = kok.z;
      if (dx * dx + dz * dz > 0.25) { hizX = hizZ = 0; for (const f of bacaklar) { f.x += dx; f.z += dz; f.t = 0; } }
      else { hizX += (dx / dt - hizX) * yk(16); hizZ += (dz / dt - hizZ) * yk(16); }
    }
    // --- yumuşak durum ---
    gT = clamp(gT + (b ? dt / 0.32 : -dt / 0.4), 0, 1); G = gT * gT * (3 - 2 * gT);
    K += (((b?.gard ?? 0)) - K) * yk(18); yorgun += ((b?.yorgun ?? 0) - yorgun) * yk(3); kacYum += ((b?.kac ?? 0) - kacYum) * yk(b?.kac ? 15 : 8);
    for (const p in poz) poz[p] += ((b?.poz === p ? 1 : 0) - poz[p]) * yk(p === 'pes' ? 4.2 : 6);
    kanallar(b); yaylar(b, dt);
    if (tk.tasi > 0) { const n = b?.nisan; tk.uz = n?.var ? clamp(v1.set(n.x, n.y, n.z).sub(kok).dot(ez) / olcek - TEKME_PAY, 0.6, 0.98) : 0.86; }
    const D = S(poz.pes, 0.02, 0.98), SEL = poz.selam, ZAF = poz.zafer, DIN = poz.dinlen, TK = tk.w, mesgul = Math.max(kol[0].kur, kol[0].git, kol[1].kur, kol[1].git, TK);
    faz += dt * (1.75 - 0.6 * yorgun) * Math.PI * 2; sek += (((1 - 0.65 * yorgun) * (1 - mesgul) * (1 - D) * (1 - SEL) * (1 - 0.7 * K) * (1 - DIN)) - sek) * yk(6);
    const ziy = Math.sin(faz) * sek, agX = Math.sin(faz * 0.31) * 0.013 * (1 - D), agZ = Math.sin(faz * 0.47 + 1) * 0.014 * (1 - D), soluk = Math.sin(faz * (0.22 + 0.2 * yorgun)) * (0.35 + yorgun);

    // --- kalça ve omurga ---
    const dur = 1 - D, yuzD = 1 - 0.8 * Math.max(SEL, ZAF, DIN) * dur; // selamda ve zaferde gövde öne döner
    const yan = tk.ad === 'yantekme' ? 1 : 0;
    const kalcaY = (DURUS.kalca * yuzD * dur + kn.kalca + yay.gy * 0.4) + TK * (yan ? 0.95 : 0.42);
    const gogusY = (DURUS.gogus * yuzD * dur + kn.gogus + yay.gy) + TK * (yan ? 0.6 : 0.5);
    const egim = DURUS.egim * (1 - SEL) + 0.12 * K + 0.12 * yorgun * dur + kn.egim + yay.gp + 0.05 * Math.abs(kacYum) - TK * (yan ? 0.16 : 0.24) + 0.3 * D + SEL * (0.05 + 0.16 * S(SEL, 0.6, 1)) - 0.1 * ZAF + 0.22 * DIN;
    const yat = kn.yat + 0.3 * kacYum + TK * (yan ? 0.26 : 0.08); // + sola
    const bk = birim, cok = (DURUS.cok * (1 - 0.6 * Math.max(SEL, ZAF)) + kn.cok + 0.05 * Math.abs(kacYum) + 0.025 * yorgun + 0.062 * K) * (1 - 0.35 * TK) - 0.009 * ziy;
    const pX = (agX + 0.07 * kacYum) * dur + TK * 0.085, pZ = P0.pelvis.z + (agZ + kn.ileri + yay.geri - 0.01) * dur + TK * 0.09 - 0.02 * D;
    const pY = (P0.pelvis.y - cok * bk) * dur + (0.5 * bk + (P0.pelvis.y - P0.thigh_l.y)) * D;
    ayaklarGuncelle(b, dt, yon, hiz);
    M(pX, pY, pZ, kalcaH); kalcaH.lerpVectors(kalcaKlip, kalcaH, G);
    pelvisKoy();
    egik(kalcaY, egim * 0.25, -yat * 0.25, q1).multiply(Q0.pelvis); donus(B.pelvis, q1, G);
    // bacak yetişmiyorsa kalça iner
    for (const f of bacaklar) ayakHedef(f, D);
    for (let k = 0; k < 2; k++) {
      let in2 = 0;
      for (const f of bacaklar) { eklem(f.ust, v2); const L = (f.la + f.lb) * olcek * 0.992, dy = v2.y - f.hedef.y, dxz = Math.hypot(v2.x - f.hedef.x, v2.z - f.hedef.z), en = Math.sqrt(Math.max(0, L * L - dxz * dxz)); if (dy > en) in2 = Math.max(in2, dy - en); }
      if (in2 > 1e-4) { kalcaH.y -= in2; pelvisKoy(); matris(B.pelvis); }
    }
    const fg = gogusY - kalcaY, sol = soluk * 0.012;
    egik(kalcaY + fg * 0.2, egim * 0.55, -yat * 0.6, q1).multiply(Q0.spine_01); donus(B.spine_01, q1, G);
    egik(kalcaY + fg * 0.6, egim * 0.85 + 0.02, -yat * 0.9, q1).multiply(Q0.spine_02); donus(B.spine_02, q1, G);
    egik(gogusY, egim + 0.05 + 0.05 * K - sol, -yat, gogusQ); q1.copy(gogusQ).multiply(Q0.spine_03); donus(B.spine_03, q1, G);
    // baş: hep rakibe bakar, çene içeride; darbede savrulur
    const cene = (0.13 + 0.14 * K + 0.08 * yorgun) * (1 - ZAF) + 0.42 * D + 0.2 * DIN + SEL * 0.24 * S(SEL, 0.6, 1) - 0.12 * ZAF, basY = gogusY * 0.12 + yay.by + 0.1 * kn.gogus, basR = -yat * 0.35 + yay.br;
    egik(gogusY * 0.55 + basY * 0.45, (egim + cene) * 0.6 + yay.bp * 0.45, -yat * 0.65 + yay.br * 0.4, q1).multiply(Q0.neck_01); donus(B.neck_01, q1, G);
    egik(basY, cene + yay.bp, basR, q1); kafa.copy(kafa0).multiplyScalar(olcek).applyQuaternion(q1); q1.multiply(Q0.head); donus(B.head, q1, G);
    kafa.add(yer(B.head, v2)); // kafanın ortası (dünya)

    // --- kollar ---
    for (let i = 0; i < 2; i++) {
      const c = kollar[i], a = kol[i], s = c.yan, n = b?.nisan;
      // omuz (köprücük): gardda hafif kalkık, yumrukta öne uzanır
      q1.copy(gogusQ).multiply(Q0['clavicle_' + c.y]); donus(c.kopru, q1, G);
      yer(c.kopru, v1); eklem(c.ust, v3).sub(v1); // köprücük → omuz
      v2.copy(v3).addScaledVector(ez, (0.02 + 0.015 * K + a.omuz) * olcek).addScaledVector(ey, (0.012 + 0.018 * K + a.omuz * 0.3 + sol * 0.5 - 0.02 * yorgun + ZAF * 0.03) * olcek);
      q2.setFromUnitVectors(v3.normalize(), v2.normalize()); q1.premultiply(q2); donus(c.kopru, q1, G);
      // gard: önde sol, çenenin yanında sağ; kapalı gardda iki eldiven yüzün önünde
      const on = i === 0, dus = 0.085 * yorgun, oyna = Math.sin(faz * 0.5 + i * 2.1) * 0.008 * sek;
      const gx = (on ? 0.1 : 0.105) * (1 - K) + 0.074 * K, gy = ((on ? -0.095 : -0.12) - dus) * (1 - K) + (0.012 - dus * 0.4) * K, gz = (on ? 0.32 : 0.2) * (1 - K) + 0.19 * K;
      const h = c.hedef.copy(kafa).addScaledVector(ex, s * gx * olcek).addScaledVector(ey, (gy + oyna) * olcek).addScaledVector(ez, gz * olcek);
      const kutup = v4.copy(ey).negate().addScaledVector(ex, s * (0.42 - 0.2 * K)).addScaledVector(ez, 0.12 * K); // dirsek aşağıda, kaburganın yanında
      const avuc = _avuc.copy(ex).multiplyScalar(-s).addScaledVector(ez, -0.55 - 0.5 * K);           // avuçlar birbirine ve yüze bakar
      eklem(c.ust, c.omuz);
      if (a.ad) { // vuruş
        const W = VURUS[a.ad], tur = W.tur, git = a.git, kur = a.kur;
        // eldivenin ortasının varacağı yer: verilen nişan ya da başın karşısı
        if (n?.var) v1.set(n.x, n.y, n.z); else M(0, 0, 0, v1).addScaledVector(ez, (tur === 'direkt' ? 1.0 : 0.62) * olcek).setY(kafa.y - 0.07 * olcek);
        if (tur === 'direkt') {
          v2.subVectors(v1, c.omuz); const L = v2.length() || 1; v2.multiplyScalar(1 / L);
          const uz = Math.min((c.la + c.lb + ELDIVEN) * olcek * 0.99, Math.max(0.3 * olcek, L - ((n?.var ? n.r : 0) + ELDIVEN_R) * olcek));
          a.eksik = n?.var ? clamp(L - (n.r + ELDIVEN_R) * olcek - uz + a.hamle, 0, 0.1) : 0; // yetişmeyen kısmı gövde öne giderek kapatır
          v3.copy(c.omuz).addScaledVector(v2, uz);
          h.addScaledVector(ez, -0.05 * kur * olcek).addScaledVector(ey, 0.02 * kur * olcek).addScaledVector(ex, s * 0.03 * kur * olcek).lerp(v3, git);
          h.addScaledVector(ey, 0.02 * Math.sin(Math.PI * Math.min(1, git)) * olcek);
          kutup.addScaledVector(ex, s * 1.1 * git).addScaledVector(ey, 0.45 * git);                    // uzanırken dirsek açılır
          avuc.lerp(v5.copy(ey).negate(), S(git, 0.15, 0.95));                                        // yumruk aşağı döner
        } else if (tur === 'krose') {
          const r = ((n?.var ? n.r : 0) + ELDIVEN_R) * olcek;
          v3.copy(v1).addScaledVector(ex, s * r * 0.92).addScaledVector(ez, -r * 0.38);                 // yandan değer
          v2.subVectors(v3, c.omuz); const L = v2.length(), en = 0.53 * olcek; a.eksik = n?.var ? clamp(L - en + a.hamle, 0, 0.1) : 0; if (L > en) v3.copy(c.omuz).addScaledVector(v2, en / L);
          v2.copy(c.omuz).addScaledVector(ex, s * 0.27 * olcek).addScaledVector(ey, 0.09 * olcek).addScaledVector(ez, 0.24 * olcek); // yayın tepesi: dışarı açılır
          h.addScaledVector(ex, s * 0.06 * kur * olcek).addScaledVector(ey, -0.05 * kur * olcek).addScaledVector(ez, -0.06 * kur * olcek);
          const k = git, u = 1 - k; h.multiplyScalar(u * u).addScaledVector(v2, 2 * u * k).addScaledVector(v3, k * k);
          kutup.multiplyScalar(1 - git).addScaledVector(ex, s * (1.0 * git + 0.4 * kur)).addScaledVector(ey, 0.42 * git + 0.35 * kur).addScaledVector(ez, -0.35 * git); // dirsek omuz hizasına kalkar
          avuc.lerp(v5.copy(ez).negate().addScaledVector(ey, -0.7), S(git, 0.1, 0.8));
        } else { // aparkat: diz bükümünden yükselir, çenenin altına
          const r = ((n?.var ? n.r : 0) + ELDIVEN_R) * olcek;
          v3.copy(v1).addScaledVector(ey, -r * 0.62).addScaledVector(ez, -r * 0.72);
          v2.subVectors(v3, c.omuz); const L = v2.length(), en = 0.52 * olcek; a.eksik = n?.var ? clamp(L - en + a.hamle, 0, 0.1) : 0; if (L > en) v3.copy(c.omuz).addScaledVector(v2, en / L);
          v2.copy(c.omuz).addScaledVector(ex, s * 0.02 * olcek).addScaledVector(ey, -0.3 * olcek).addScaledVector(ez, 0.3 * olcek);
          h.addScaledVector(ey, -0.17 * kur * olcek).addScaledVector(ez, 0.02 * kur * olcek).addScaledVector(ex, s * 0.02 * kur * olcek);
          const k = git, u = 1 - k; h.multiplyScalar(u * u).addScaledVector(v2, 2 * u * k).addScaledVector(v3, k * k);
          kutup.addScaledVector(ez, -0.9 * git).addScaledVector(ex, s * 0.1 * git);
          avuc.lerp(v5.copy(ez).negate().addScaledVector(ey, 0.2), S(git, 0, 0.6));
        }
      }
      if (TK > 0) { // tekmede kollar dengeler: sağ kol aşağı geriye süpürür, sol el yüzü korur
        if (i) { M(-0.4, 0.98, yan ? -0.24 : -0.16, v3); h.lerp(v3, TK * 0.92); kutup.addScaledVector(ez, -0.9 * TK).addScaledVector(ex, -0.6 * TK); }
        else { v3.copy(kafa).addScaledVector(ex, 0.17 * olcek).addScaledVector(ey, -0.1 * olcek).addScaledVector(ez, 0.3 * olcek); h.lerp(v3, TK); }
      }
      if (D > 0.001) { // diz çökmüş: eldivenler öndeki dizin üstünde
        M(on ? 0.17 : 0.045, 0.6 * bk, on ? 0.27 : 0.24, v3); h.lerp(v3, D); kutup.addScaledVector(ex, s * 0.7 * D).addScaledVector(ez, -0.5 * D); avuc.lerp(v5.copy(ey).negate(), D);
      }
      if (SEL > 0.001) { M(s * 0.082, 1.3 * boyK, 0.36, v3); h.lerp(v3, SEL); kutup.addScaledVector(ex, s * 0.9 * SEL); avuc.lerp(v5.copy(ex).multiplyScalar(-s), SEL); }
      if (ZAF > 0.001) { M(s * 0.34, (2.0 + 0.02 * Math.sin(faz * 0.6)) * boyK, 0.1, v3); h.lerp(v3, ZAF); kutup.addScaledVector(ex, s * 1.6 * ZAF).addScaledVector(ey, 0.6 * ZAF); avuc.lerp(v5.copy(ez), ZAF); }
      if (DIN > 0.001) { M(s * 0.27, 0.93 * boyK, 0.17, v3); h.lerp(v3, DIN); kutup.addScaledVector(ex, s * 0.5 * DIN).addScaledVector(ez, -0.8 * DIN); avuc.lerp(v5.copy(ex).multiplyScalar(-s), DIN); }
      kolCoz(c, h, kutup, avuc, G);
    }

    // --- bacaklar ---
    for (const f of bacaklar) bacakCoz(f);
    B.pelvis.updateMatrixWorld(true);
    for (let i = 0; i < parmak.length; i++) parmak[i][0].quaternion.slerp(parmak[i][1], kare.yumruk ? 1 : G);
    if (!b && G === 0 && bacaklar.every((f) => f.w <= 0.001 && f.t === 0)) acik = false;
    return true;
  }

  // ayak bileğinin hedefi ve ayağın dönüşü
  function ayakHedef(f, D) {
    const A = AYAK[f.i], don = f.i ? kn.arka : kn.on, adim = f.t > 0 ? Math.sin(Math.PI * Math.min(1, f.t / f.sure)) : 0;
    let p = A.p * (1 - 0.7 * Math.max(poz.selam, poz.zafer)) + 0.035 * Math.sin(faz) * sek + 0.12 * adim, yaw = f.yaw;
    if (f.i) { p += 0.3 * don; yaw += 0.72 * don; } else { p += 0.34 * don; yaw -= 0.62 * don; } // ayak ucunda döner, topuk kalkar
    if (D > 0.001) p = p * (1 - D) + (f.i ? 1.25 : 0) * D;
    if (tk.w > 0 && !f.i) { yaw += (tk.ad === 'yantekme' ? 0.75 : 0.3) * tk.w; p = p * (1 - tk.w) + 0.05 * tk.w; } // basan ayak dışa döner
    f.kp = p;
    q1.setFromAxisAngle(Y, yaw).multiply(q2.setFromAxisAngle(X, p));
    f.don.copy(q1).multiply(f.cBas); f.ucDon = (f.ucDon ?? Q()).setFromAxisAngle(Y, yaw).multiply(f.cUc);
    v3.copy(f.ofs).applyQuaternion(q1);
    f.hedef.set(f.x + v3.x * olcek, kok.y + (f.ucY + v3.y) * olcek + f.yuk, f.z + v3.z * olcek);
    f.dizYon = (f.dizYon ?? V()).set(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.8).addScaledVector(ez, 0.45);
    if (D > 0.001 && f.i) f.dizYon.multiplyScalar(1 - D).addScaledVector(ez, D).addScaledVector(ey, -0.5 * D);
    if (f.i && tk.tasi > 0) { // tekme: yer → diz çekili → uzanış
      const yan = tk.ad === 'yantekme';
      if (yan) { M(-0.34, 0.5 * birim, 0.02, v1); M(0.1, 0.56 * birim, tk.uz - 0.02, v2); } else { M(-0.1, 0.62 * birim, 0.3, v1); M(-0.02, 0.94 * birim, tk.uz, v2); }
      v1.lerp(v2, tk.git); v1.y += Math.sin(Math.PI * tk.tasi) * 0.03; f.hedef.lerp(v1, tk.tasi);
      if (yan) f.dizYon.multiplyScalar(1 - tk.tasi).addScaledVector(ex, -0.7 * tk.tasi).addScaledVector(ez, 0.6 * tk.tasi).addScaledVector(ey, 0.55 * tk.tasi);
      else f.dizYon.multiplyScalar(1 - tk.tasi).addScaledVector(ey, 0.9 * tk.tasi).addScaledVector(ez, 0.55 * tk.tasi);
    }
    if (f.w < 0.9995) { f.hedef.lerpVectors(f.klipBilek, f.hedef, f.w); f.dizYon.normalize().multiplyScalar(f.w).addScaledVector(f.klipDiz, 1 - f.w); }
  }
  function bacakCoz(f) {
    eklem(f.ust, _E); const la = f.la * olcek, lb = f.lb * olcek, w = Math.max(G, f.w);
    _d.subVectors(f.hedef, _E); let d = _d.length(); _d.multiplyScalar(1 / d); d = clamp(d, Math.abs(la - lb) + 0.02, (la + lb) * 0.9985);
    _k.copy(f.dizYon).addScaledVector(_d, -f.dizYon.dot(_d)); if (_k.lengthSq() < 1e-8) _k.copy(ez).addScaledVector(_d, -ez.dot(_d)); _k.normalize();
    const cA = clamp((la * la + d * d - lb * lb) / (2 * la * d), -1, 1), sA = Math.sqrt(1 - cA * cA);
    _u.copy(_d).multiplyScalar(cA).addScaledVector(_k, sA); _l.copy(_d).multiplyScalar(d).addScaledVector(_u, -la).normalize(); _n.crossVectors(_d, _k).negate().normalize();
    cerceve(_u, _n, q1).multiply(f.uT); donus(f.ust, q1, w);
    cerceve(_l, _n, q1).multiply(f.lT); donus(f.alt, q1, w);
    if (w < 0.9995) { f.ust.updateMatrixWorld(true); v3.subVectors(yer(f.alt, v2), _E); ikiKemikIK(f.ust, f.alt, f.ayak, f.hedef, _k); } // karışımda bilek yine tam yerinde
    q1.copy(f.don);
    if (f.i && tk.tasi > 0) { f.alt.matrixWorld.decompose(pp, q2, ps); q2.multiply(f.bagil); if (tk.ad === 'yantekme') q2.premultiply(q3.setFromAxisAngle(v3.copy(_n), -0.55 * tk.tasi)); q1.slerp(q2, tk.tasi); }
    if (f.w < 0.9995) q1.slerpQuaternions(f.klipQ, q2.copy(q1), f.w);
    donus(f.ayak, q1, 1);
    if (!(f.i && tk.tasi > 0.3)) { if (f.w > 0) { q1.copy(f.ucDon); ustDon(f.uc, q3).invert().multiply(q1); f.uc.quaternion.copy(klip.get(f.uc)).slerp(q3, f.w * (f.i && tk.tasi > 0 ? 1 - tk.tasi / 0.3 : 1)); matris(f.uc); } }
  }

  Object.defineProperties(uygula, { aktif: { get: () => acik }, agirlik: { get: () => G } }); // Object.assign alıcıyı kopyalamaz, değeri dondururdu
  return Object.assign(uygula, { kafa, bacaklar, kollar, kanal: kn, kollarDurum: kol, adimda });
}
