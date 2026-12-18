// Keklik (çil keklik, Alectoris chukar): Doğu Anadolu'nun kayalık, kuru yamaçlarının kuşu. Kodla çizilir; tek InstancedMesh.
// Kanat çırpma, katlanma ve baş gagalama köşe gölgelendiricisinde (parça kimliği + eklem noktası; örnek niteliği iHal).
// Davranış: sürü (6–10) yerde yürür, gagalar; yaklaşınca önce yokuş yukarı koşar, daha yakında ya da silah sesinde sürü kuş kuş
// havalanır (kanat vınlaması, ötüş), ağaç tepelerinin üstünden yamaç aşağı açık bir yere uçar, süzülür, konar, toplanır.
// Vurulan kuş hızıyla düşer, yerde kalır (toplanır). Ara sıra "çakır çakır" öter: avcı sürüyü sesinden bulur.
import * as THREE from './lib/three.module.js';
import { Biriktir, ortamIsigi } from './av-agac.js';

const R = (h) => new THREE.Color(h);
const K = { sirt: R('#8c8275'), karin: R('#dcc8a4'), gogus: R('#a3a6a8'), bar: R('#2a231e'), kestane: R('#8b4a2a'), girtlak: R('#f1ead9'), gerdan: R('#1d1a18'), gaga: R('#c8322a'), ayak: R('#c4402f'), kanat: R('#8a7f70'), kanatUc: R('#5d5347'), kanatAlt: R('#cfc4b2'), kuyruk: R('#a0603a'), goz: R('#120d08') };
const acıFark = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));

const GLSL = `
attribute float aParca; attribute vec3 aPivot; attribute vec4 iHal;
mat3 kDonX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 kDonY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 kDonZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
void kusPoz(inout vec3 p, inout vec3 n) {
  float pr = aParca;
  if (pr < 0.5) return;
  if (pr < 2.5) { // kanat: katlıyken kısalıp geriye yatar; açıkken çırpar (yukarı-aşağı)
    float s = pr < 1.5 ? -1.0 : 1.0, ac = iHal.y;
    vec3 q = p - aPivot; q.x *= mix(0.5, 1.0, ac);
    mat3 Rk = kDonZ(s * ((sin(6.2831853 * iHal.x) * 0.95 * iHal.w + 0.12) * ac)) * kDonY(s * (1.0 - ac) * 1.35);
    p = aPivot + Rk * q; n = Rk * n;
  } else { mat3 Rb = kDonX(iHal.z); p = aPivot + Rb * (p - aPivot); n = Rb * n; } // baş: gagalama
}`;
function kusMalzemesi() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec3 kP = position; vec3 kN = normal; kusPoz(kP, kN); objectNormal = kN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = kP;');
  };
  m.customProgramCacheKey = () => 'avKus1';
  return ortamIsigi(m, 1.25);
}

// geometri: +z ileri, köken ayakların altında (yerde); boy ~34 cm
function keklikGeometrisi(ayr = 1) {
  const B = new Biriktir(), parca = [], pivot = [];
  const isle = (n0, pr, pv) => { const n = B.P.length / 3; for (let i = n0; i < n; i++) { parca.push(pr); pivot.push(...pv); } };
  const ekle = (geo, renk, m, pr = 0, pv = [0, 0, 0]) => { const n0 = B.P.length / 3; B.ekle(geo, renk, m); isle(n0, pr, pv); };
  const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, 0)), new THREE.Vector3(sx, sy, sz));
  const seg = ayr > 0.7 ? 12 : 8;
  // gövde: tombul; sırt gri-kahve, göğüs gri, karın açık; böğürde siyah ve kestane çizgiler
  ekle(new THREE.SphereGeometry(1, seg, seg - 2), (x, y, z) => {
    const ly = (y - 0.135) / 0.085, lz = z / 0.145, lx = Math.abs(x) / 0.088;
    if (lx > 0.55 && ly > -0.55 && ly < 0.35 && lz > -0.6 && lz < 0.45) return Math.sin(z * 95) > 0.35 ? K.bar : Math.sin(z * 95 + 1.2) > 0.4 ? K.kestane : K.karin; // böğür çizgileri
    if (ly > 0.2) return new THREE.Color().copy(K.sirt).multiplyScalar(0.95 + Math.sin(x * 60) * 0.05);
    return lz > 0.25 ? K.gogus : K.karin;
  }, M(0, 0.135, -0.01, 0.088, 0.085, 0.145));
  // boyun ve baş (gagalama: baş parçası 3, eklem boyun dibinde)
  const BP = [0, 0.17, 0.08];
  ekle(new THREE.CylinderGeometry(0.03, 0.04, 0.07, seg, 1, true), K.gogus, M(0, 0.19, 0.095, 1, 1, 1, 0.5), 3, BP);
  ekle(new THREE.SphereGeometry(1, seg, seg - 2), (x, y, z) => {
    const ly = (y - 0.228) / 0.04, lz = (z - 0.125) / 0.045;
    if (Math.abs(ly + 0.25 - lz * 0.25) < 0.17 && lz > -0.6) return K.gerdan; // gözden gerdana siyah şerit
    if (ly < -0.2 && lz > 0) return K.girtlak;                               // beyaz gırtlak
    return K.gogus;
  }, M(0, 0.228, 0.125, 0.04, 0.04, 0.047), 3, BP);
  ekle(new THREE.ConeGeometry(0.013, 0.03, 6).rotateX(Math.PI / 2), K.gaga, M(0, 0.222, 0.175), 3, BP);
  for (const s of [-1, 1]) ekle(new THREE.SphereGeometry(0.008, 6, 4), K.goz, M(s * 0.031, 0.238, 0.14), 3, BP);
  // kuyruk: kısa, kestane kenarlı yelpaze
  ekle(new THREE.BoxGeometry(0.07, 0.012, 0.08), (x) => (Math.abs(x) > 0.022 ? K.kuyruk : K.sirt), M(0, 0.145, -0.17, 1, 1, 1, 0.35));
  // bacaklar (kırmızı) ve parmaklar
  for (const s of [-1, 1]) {
    { const n0 = B.P.length / 3; B.boru([s * 0.028, 0.075, 0.005], [s * 0.028, 0.008, 0.012], 0.007, 0.006, K.ayak, 5); isle(n0, 0, [0, 0, 0]); }
    for (const a of [-0.5, 0, 0.5]) { const n0 = B.P.length / 3; B.boru([s * 0.028, 0.006, 0.012], [s * 0.028 + Math.sin(a) * 0.03, 0.004, 0.012 + Math.cos(a) * 0.03], 0.004, 0.003, K.ayak, 4); isle(n0, 0, [0, 0, 0]); }
  }
  // kanatlar (1 sol, 2 sağ): açık biçimde kurulur (omuzdan uca), gölgelendirici katlar ve çırpar
  for (const [s, pr] of [[-1, 1], [1, 2]]) {
    const pv = [s * 0.06, 0.17, 0.035], n0 = B.P.length / 3;
    const kon = (u, w) => [pv[0] + s * u, pv[1] + 0.004 * Math.sin(u * 9), pv[2] + w]; // u: açıklık (0..0.27), w: kiriş (z)
    const kesit = [[0, 0.06, -0.1], [0.08, 0.065, -0.12], [0.16, 0.05, -0.12], [0.22, 0.03, -0.1], [0.27, 0.0, -0.05]];
    for (let i = 0; i < kesit.length - 1; i++) {
      const [u0, on0, ar0] = kesit[i], [u1, on1, ar1] = kesit[i + 1], t0 = i / (kesit.length - 1), t1 = (i + 1) / (kesit.length - 1);
      const a = kon(u0, on0), b = kon(u1, on1), c = kon(u1, ar1), d = kon(u0, ar0);
      const r0 = new THREE.Color().copy(K.kanat).lerp(K.kanatUc, t0 * t0), r1 = new THREE.Color().copy(K.kanat).lerp(K.kanatUc, t1 * t1);
      const ust = [0, 1, 0], alt = [0, -1, 0];
      if (s > 0) { B.ucgen(a, c, b, r0, r1, r1, ust, ust, ust); B.ucgen(a, d, c, r0, r0, r1, ust, ust, ust); } else { B.ucgen(a, b, c, r0, r1, r1, ust, ust, ust); B.ucgen(a, c, d, r0, r1, r0, ust, ust, ust); }
      const y = [0, -0.006, 0], ka = K.kanatAlt;
      const a2 = a.map((v, k) => v + y[k]), b2 = b.map((v, k) => v + y[k]), c2 = c.map((v, k) => v + y[k]), d2 = d.map((v, k) => v + y[k]);
      if (s > 0) { B.ucgen(a2, b2, c2, ka, ka, ka, alt, alt, alt); B.ucgen(a2, c2, d2, ka, ka, ka, alt, alt, alt); } else { B.ucgen(a2, c2, b2, ka, ka, ka, alt, alt, alt); B.ucgen(a2, d2, c2, ka, ka, ka, alt, alt, alt); }
    }
    isle(n0, pr, pv);
  }
  const g = B.geometri();
  g.setAttribute('aParca', new THREE.Float32BufferAttribute(parca, 1));
  g.setAttribute('aPivot', new THREE.Float32BufferAttribute(pivot, 3));
  return g;
}

// saha: { icinde, zeminY, kusYeri(cx?, cz?, r?) → [x,z] (açık, kayalık yamaç) | null, ucusHedefi(x, z, kacYon) → [x,z] | null }
export function kekliklerKur({ sahne, saha, mobil = false, ses = null }) {
  const KAP = mobil ? 36 : 64, SURU = mobil ? 4 : 5;
  const geo = keklikGeometrisi(mobil ? 0.6 : 1);
  const iHal = new THREE.InstancedBufferAttribute(new Float32Array(KAP * 4), 4); iHal.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iHal', iHal);
  const im = new THREE.InstancedMesh(geo, kusMalzemesi(), KAP);
  im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false; im.castShadow = !mobil; im.receiveShadow = true; im.name = 'av_keklik';
  sahne.add(im);
  const liste = [], suruler = [];
  let kimlik = 1;
  const rnd = Math.random;
  const T = { ad: 'Keklik' };

  function suruKur(x, z, n) {
    const s = { x, z, uyeler: [], durum: 'yer', uyari: 0, otme: 4 + rnd() * 20 };
    suruler.push(s);
    for (let i = 0; i < n; i++) {
      const a = rnd() * 6.283, d = 1 + rnd() * 5;
      const k = { id: kimlik++, tur: 'keklik', T, suru: s, x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, y: 0, vx: 0, vy: 0, vz: 0, yon: rnd() * 6.283, durum: 'yer', sure: rnd() * 3, faz: rnd(), ac: 0, cirp: 0, bas: 0, egim: 0, yatis: 0, olcek: 0.92 + rnd() * 0.16, olu: false, dusme: 0, hedef: null, gecikme: 0, kanatT: 0 };
      k.y = saha.zeminY(k.x, k.z); liste.push(k); s.uyeler.push(k);
    }
    return s;
  }
  function doldur(oyuncu, ilk = false) {
    const canli = liste.filter((k) => !k.olu).length;
    if (suruler.filter((s) => s.uyeler.some((k) => !k.olu)).length >= SURU || liste.length >= KAP - 6) return;
    for (let deneme = 0; deneme < 30; deneme++) {
      const p = saha.kusYeri(); if (!p) continue;
      const dx = p[0] - oyuncu.x, dz = p[1] - oyuncu.z, d = Math.hypot(dx, dz);
      if (d < (ilk ? 90 : 200)) continue;
      suruKur(p[0], p[1], Math.min(KAP - liste.length, (mobil ? 5 : 6) + Math.floor(rnd() * 5)));
      if (!ilk || suruler.length >= SURU) return;
    }
    void canli;
  }
  function sil(k) {
    const i = liste.indexOf(k); if (i >= 0) liste.splice(i, 1);
    const s = k.suru, j = s.uyeler.indexOf(k); if (j >= 0) s.uyeler.splice(j, 1);
    if (!s.uyeler.length) suruler.splice(suruler.indexOf(s), 1);
  }
  // sürü havalanır: kuşlar 0,05–0,6 sn arayla; her biri kendi hedefine (sürünün iniş yerinin çevresi)
  function havalan(s, ox, oz) {
    if (s.durum === 'ucus') return;
    s.durum = 'ucus';
    const kac = Math.atan2(s.x - ox, s.z - oz) + (rnd() - 0.5) * 0.8;
    const hedef = saha.ucusHedefi(s.x, s.z, kac) ?? [s.x + Math.sin(kac) * 180, s.z + Math.cos(kac) * 180];
    s.x = hedef[0]; s.z = hedef[1];
    let g = 0;
    for (const k of s.uyeler) {
      if (k.olu || k.durum === 'dus') continue;
      k.durum = 'kalkis'; k.gecikme = g; g += 0.05 + rnd() * 0.12; k.sure = 0;
      k.hedef = [hedef[0] + (rnd() - 0.5) * 30, hedef[1] + (rnd() - 0.5) * 30];
    }
    ses?.keklikKalkis?.(Math.hypot(s.uyeler[0]?.x - ox, s.uyeler[0]?.z - oz) || 30);
  }
  function silahSesi(x, z) {
    for (const s of suruler) { const k = s.uyeler.find((q) => !q.olu); if (k && Math.hypot(k.x - x, k.z - z) < 130 && s.durum !== 'ucus') havalan(s, x, z); }
  }

  function guncelle(dt, oyuncu) {
    for (const s of suruler) {
      const canli = s.uyeler.filter((k) => !k.olu && k.durum !== 'dus');
      if (!canli.length) continue;
      if (s.durum === 'yer') {
        // algı: sürünün en yakın kuşuna göre; yürürken 22 m, koşarken 36 m, çömelik 13 m'de havalanır; 1,7 katında yokuş yukarı kaçar
        let en = Infinity; for (const k of canli) en = Math.min(en, Math.hypot(k.x - oyuncu.x, k.z - oyuncu.z));
        const kalk = oyuncu.comel ? 13 : oyuncu.gurultu > 50 ? 36 : oyuncu.gurultu > 20 ? 22 : 15;
        if (en < kalk) havalan(s, oyuncu.x, oyuncu.z);
        else if (en < kalk * 1.7 && oyuncu.hareketli) { s.uyari = Math.min(1, s.uyari + dt * 0.8); }
        else s.uyari = Math.max(0, s.uyari - dt * 0.15);
        // keklik sabah ve akşamüstü çok öter, öğlen seyrek, gece susar
        const sa = oyuncu.saat ?? 13, ot = sa < 5 || sa > 20.5 ? 0 : sa < 10 || sa > 16.5 ? 1 : 0.35;
        s.otme -= dt * ot; if (s.otme <= 0 && en < 420) { s.otme = 8 + rnd() * 22; ses?.keklikOt?.(en); }
      } else if (canli.every((k) => k.durum === 'yer')) { s.durum = 'yer'; s.uyari = 0.4; }
    }
    for (const k of liste) {
      if (k.olu) continue;
      const zy = saha.zeminY(k.x, k.z);
      if (k.durum === 'yer') {
        // yürü, gagala; uyarıdaysa yokuş yukarı koş (keklik tehlikede önce koşar)
        const s = k.suru; k.sure -= dt;
        const yukari = s.uyari > 0.3;
        if (k.sure <= 0) { k.sure = 0.6 + rnd() * 2; k.hedefYon = yukari ? saha.yokusYukari(k.x, k.z) + (rnd() - 0.5) * 0.6 : k.yon + (rnd() - 0.5) * 2; k.yuru = yukari || rnd() < 0.5; }
        const toplanma = Math.hypot(s.x - k.x, s.z - k.z) > 9 ? Math.atan2(s.x - k.x, s.z - k.z) : null;
        const hy = toplanma ?? k.hedefYon ?? k.yon;
        k.yon += acıFark(hy, k.yon) * Math.min(1, dt * 4);
        const v = k.yuru ? (yukari ? 3.2 : 0.55) : 0;
        if (v) { const nx = k.x + Math.sin(k.yon) * v * dt, nz = k.z + Math.cos(k.yon) * v * dt; if (saha.icinde(nx, nz) && !saha.engelVar(nx, nz, 0.15)) { k.x = nx; k.z = nz; } }
        k.faz = (k.faz + dt * (v ? 2 + v * 1.5 : 0)) % 1;
        k.bas = k.yuru ? Math.sin(k.faz * 12.57) * 0.12 : (Math.sin(performance.now() * 0.004 + k.id) > 0.55 ? 0.9 : 0.05); // gagala
        k.y = zy + (v ? Math.abs(Math.sin(k.faz * 6.283)) * 0.01 : 0); k.ac = Math.max(0, k.ac - dt * 4); k.cirp = 0; k.egim = 0; k.yatis = 0;
        k.vx = k.vz = 0;
      } else if (k.durum === 'kalkis' || k.durum === 'ucus' || k.durum === 'inis') {
        if (k.gecikme > 0) { k.gecikme -= dt; if (k.gecikme > 0) { k.y = zy; continue; } k.sure = 0; }
        k.sure += dt;
        const [tx, tz] = k.hedef, dx = tx - k.x, dz = tz - k.z, kalan = Math.hypot(dx, dz);
        const istenenYon = Math.atan2(dx, dz), onceYon = k.yon;
        k.yon += acıFark(istenenYon, k.yon) * Math.min(1, dt * (k.durum === 'kalkis' ? 1.2 : 2.2));
        k.yatis += ((acıFark(k.yon, onceYon) / Math.max(dt, 1e-3)) * 0.35 - k.yatis) * Math.min(1, dt * 4);
        if (k.durum === 'kalkis') { // patlar gibi havalanır: hızlı çırpış, dik yükseliş
          const hiz = Math.min(15, 4 + k.sure * 9);
          k.vx = Math.sin(k.yon) * hiz; k.vz = Math.cos(k.yon) * hiz; k.vy = Math.max(0, 5.5 - k.sure * 3);
          k.ac = Math.min(1, k.ac + dt * 10); k.cirp = 1; k.kanatT = 0;
          if (k.sure > 1.3) k.durum = 'ucus';
        } else if (k.durum === 'ucus') { // çırp–süzül; ağaç tepelerinin üstünde, inişe yaklaştıkça alçalır
          const hiz = 15 + (k.id % 5) * 0.6, irtifa = zy + Math.min(16, 4 + kalan * 0.12);
          k.vx = Math.sin(k.yon) * hiz; k.vz = Math.cos(k.yon) * hiz; k.vy += ((irtifa - k.y) * 1.4 - k.vy) * Math.min(1, dt * 2);
          k.kanatT += dt; const cevrim = (k.kanatT % 2.4); k.cirp = cevrim < 1.0 ? 1 : 0; // 1 sn çırpış, 1,4 sn süzülüş (kanat aşağı bükük)
          k.ac = 1;
          if (kalan < 22) k.durum = 'inis';
        } else { // iniş: yavaşla, alçal, son anda çırp, kon
          const hiz = Math.max(1.5, kalan * 0.7);
          k.vx = Math.sin(k.yon) * hiz; k.vz = Math.cos(k.yon) * hiz; k.vy += ((zy + 0.3 - k.y) * 3 - k.vy) * Math.min(1, dt * 3);
          k.cirp = k.y - zy < 1.5 ? 1 : 0.3; k.ac = 1;
          if (k.y - zy < 0.25 && kalan < 4) { k.durum = 'yer'; k.sure = 1 + rnd() * 2; k.y = zy; k.suru.uyari = 0.5; }
        }
        k.x += k.vx * dt; k.z += k.vz * dt; k.y += k.vy * dt; k.y = Math.max(k.y, zy);
        k.faz = (k.faz + dt * 13 * (k.cirp > 0.5 ? 1 : 0.15)) % 1; // ~13 çırpış/sn
        k.egim = Math.atan2(k.vy, Math.hypot(k.vx, k.vz)); k.bas = -0.1;
      } else if (k.durum === 'dus') { // vuruldu: hızıyla düşer, takla atar
        k.vy -= 9.8 * dt; k.vx *= Math.exp(-0.8 * dt); k.vz *= Math.exp(-0.8 * dt);
        k.x += k.vx * dt; k.z += k.vz * dt; k.y += k.vy * dt; k.yatis += dt * 7; k.ac = 0.6; k.cirp = 0;
        if (k.y <= zy) { k.y = zy; k.olu = true; k.dusme = 1; k.yatis = Math.PI / 2; k.egim = 0; ses?.toynak?.(30); }
      }
    }
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function yaz() {
    let i = 0;
    for (const k of liste) {
      if (i >= KAP) break;
      const yat = k.olu ? Math.PI / 2 * (k.id % 2 ? 1 : -1) : Math.max(-0.9, Math.min(0.9, k.yatis));
      _q.setFromEuler(_e.set(-k.egim, k.yon, k.durum === 'dus' ? k.yatis : yat, 'YXZ'));
      _m.compose(_p.set(k.x, k.y + (k.olu ? 0.08 : 0), k.z), _q, _s.setScalar(k.olcek));
      im.setMatrixAt(i, _m);
      const a = iHal.array; a[i * 4] = k.faz; a[i * 4 + 1] = k.ac; a[i * 4 + 2] = k.olu ? 0.3 : k.bas; a[i * 4 + 3] = k.cirp;
      i++;
    }
    im.count = i; im.instanceMatrix.needsUpdate = true; iHal.needsUpdate = true;
  }
  // saçma tanesi (ışın) → en yakın kuş { k, t, lp }; gövde ~7,5 cm yarıçaplı küre (uçarken kanatlar dahil ~12 cm)
  function vur(o, d, maxT) {
    let en = null;
    for (const k of liste) {
      if (k.olu || k.durum === 'dus') continue;
      const cx = k.x, cy = k.y + 0.14 * k.olcek, cz = k.z, lx = cx - o.x, ly = cy - o.y, lz = cz - o.z;
      const tca = lx * d.x + ly * d.y + lz * d.z; if (tca < 0 || tca > maxT + 1) continue;
      const r = (k.durum === 'yer' ? 0.075 : 0.12) * k.olcek, d2 = lx * lx + ly * ly + lz * lz - tca * tca; if (d2 > r * r) continue;
      const t = tca - Math.sqrt(r * r - d2); if (t > maxT || (en && t >= en.t)) continue;
      // yerel nokta (rapor çizimi): kuşun yönüne göre
      const px = o.x + d.x * t - k.x, py = o.y + d.y * t - k.y, pz = o.z + d.z * t - k.z, c = Math.cos(-k.yon), s = Math.sin(-k.yon);
      const rg = 0.075 * k.olcek; // gövde (kanat dışı)
      en = { h: k, t, govde: d2 < rg * rg, lp: [(px * c + pz * s) / k.olcek, py / k.olcek, (-px * s + pz * c) / k.olcek] };
    }
    return en;
  }
  // saçma isabeti: 1 tane uzakta kuşu yere indirmeyebilir; 2+ tane düşürür
  function isabetSacma(k, taneler, mesafe, silah = 'cifte') {
    if (k.olu || k.durum === 'dus') return 'yok';
    if (silah === 'cifte' && taneler.length < 2 && mesafe > 28 && rnd() < 0.5) { if (k.suru.durum !== 'ucus') havalan(k.suru, k.x - Math.sin(k.yon) * 5, k.z - Math.cos(k.yon) * 5); return 'kacti'; }
    const govde = taneler.filter((q) => q.govde !== false); // ete giren taneler (kanada değenler sayılmaz)
    k.vurus = { bolge: silah === 'cifte' ? 'sacma' : 'tufek', noktalar: (govde.length ? govde : taneler).map((q) => q.lp), mesafe, silah, saçma: silah === 'cifte' ? Math.max(1, govde.length) : 0 };
    k.olumMesafe = mesafe;
    if (k.durum === 'yer') { k.olu = true; k.dusme = 1; k.vx = k.vy = k.vz = 0; }
    else { k.durum = 'dus'; k.vy = Math.min(k.vy, 1); }
    if (k.suru.durum !== 'ucus') havalan(k.suru, k.x, k.z);
    return 'oldu';
  }
  return {
    im, liste, doldur, guncelle, yaz, vur, isabetSacma, silahSesi, sil,
    enYakinOlu(x, z, r = 2.6) { let en = null, ed = r; for (const k of liste) if (k.olu) { const d = Math.hypot(k.x - x, k.z - z); if (d < ed) { ed = d; en = k; } } return en; },
  };
}
