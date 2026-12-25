// Arazi tipi motosiklet (enduro / çift amaçlı, 450 cc sınıfı, 2020'ler): markasız, özgün tasarım. Örnek alınan sınıf:
// bugünün sokağa çıkabilen enduro motosikletleri (21" ön / 18" arka telli jantlar ve kabaralı arazi lastikleri, uzun
// yollu ters çatal ve çatal korumaları, alt maşaya bağlı yüksek ön çamurluk, LED farlı far maskesi, kalın gidon ve el
// korumaları, radyatör kanatları, uzun düz sele, boru şasi, tek silindirli motor ve alüminyum karter koruması, sağda
// yüksek egzoz, ince arka çamurluk, LED stop, küçük aynalar ve sinyaller). Logo, amblem ya da tanınır bir model ayrıntısı yok.
// Plastikler (kanatlar, yan paneller, çamurluklar, far maskesi, el korumaları) gövde rengindedir; alt kısımlarında siyah
// desen boya gölgelendiricisinde keskin çizilir (arac-motor.js motorMalzemeleri).
// Hareket, çizim düzeni ve araç arayüzü Süper Sport ile ortak (arac-motor.js motorBirlestir): viraja yatış, tırnak
// ekseninde dönen ön takım, uzun yollu süspansiyon, durunca ayak yere, park edince yan sehpa. Sürücü dik oturur.
// Yerel eksenler: +Z ileri, +X sol, +Y yukarı; lastiklerin altı tam y = 0.
import * as THREE from './lib/three.module.js';
import { egri, M, K, Yigin } from './arac-ortak.js';
import {
  motorMalzemeleri, motorBirlestir, dortlu, duzDortlu, yariKesit, ucK, ucSatirlari, normalBul, yuzeyYaz, supur, dondur,
  silindir, kutuM, satirlar, ekle, fark, capraz, ic, birim, sinir, kar, yumusakYol,
} from './arac-motor.js';

// ~110 kg (+ sürücü), ~60 PS: çevik, toprakta tutunur; en çok ~160 km/sa
export const ENDURO_SURUS = {
  maxHiz: 45, ivme: 11.5, fren: 15, donus: 1.15, agirlik: 210, yerdenYukseklik: 0.33, tekerYaricap: 0.344, aks: 1.485,
  yariEn: 0.44, burun: 1.15,
};

// ---------------------------------------------------------------------------------------------
// Ölçüler (m)
// ---------------------------------------------------------------------------------------------
const ON_AKS = 0.74, ARKA_AKS = -0.745;
const R_ON = 0.348, R_ARKA = 0.34, JANT_ON = 0.2667, JANT_ARKA = 0.2286, R_ORT = 0.344;
const TAC_ON = 0.058, TAC_ARKA = 0.082;
const TIRNAK = 26.5 * Math.PI / 180;
const CATAL_OFS = 0.022, CATAL_X = 0.095, T_O = 0.78;
const D_EKSEN = [0, Math.cos(TIRNAK), -Math.sin(TIRNAK)];
const N_EKSEN = [0, Math.sin(TIRNAK), Math.cos(TIRNAK)];
const DIR_O = [0, R_ON - CATAL_OFS * N_EKSEN[1] + T_O * D_EKSEN[1], ON_AKS - CATAL_OFS * N_EKSEN[2] + T_O * D_EKSEN[2]];
const PIVOT = [0, 0.48, -0.12];
const GOZ = [0, 1.69, -0.05];
const aksNokta = (t, x = 0, ofs = CATAL_OFS) => [x, R_ON + t * D_EKSEN[1] + ofs * N_EKSEN[1], ON_AKS + t * D_EKSEN[2] + ofs * N_EKSEN[2]]; // çatal ekseninde (gövde)

// Renkler
const SIYAH = '#0c0d0f', SASI_R = '#34373c', ALU_R = '#b4b9bf', CELIK = '#c3c7cc', LASTIK_R = '#141517', JANT_R = '#16171a';
const MOTOR_R = '#232528', MAGNEZ = '#4c4f54', TURUNCU = '#d3651c', ALTIN = '#c79f45', PLASTIK = '#151618';

// ---------------------------------------------------------------------------------------------
// Yardımcılar: geometriyi (dönüşümle) yığına köşe başına desenle yaz; ayna dönüşümünde sarım düzeltilir
// ---------------------------------------------------------------------------------------------
function geoYaz(y, geo, mat, { desen = null, renk = null, m = null, k = K.YOK } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.applyMatrix4(mat);
  g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal;
  if (renk) y.ayar(renk, m ?? y.m, k);
  const v = (i) => [P.getX(i), P.getY(i), P.getZ(i)], n = (i) => [N.getX(i), N.getY(i), N.getZ(i)];
  for (let i = 0; i < P.count; i += 3) {
    let a = i, b = i + 1, c = i + 2;
    const f = capraz(fark(v(b), v(a)), fark(v(c), v(a)));
    const o = ekle(ekle(n(a), n(b)), n(c));
    if (ic(f, o) < 0) { const t = b; b = c; c = t; }
    for (const j of [a, b, c]) { const p = v(j); if (desen) y.k = desen(p); y.kose(p, n(j)); }
  }
  g.dispose(); geo.dispose();
  return y;
}
// (z, y) düzlemindeki çokgen, x'te kalınlıkla (kenarları pahlı); x0: iç yüz, toe/egik: dönüşler; iki yanda
function panel(y, nokta, { x0, kal = 0.012, pah = 0.004, toe = 0, egik = 0, desen = null, renk = '#ffffff', m = [0, 0], egri: seg = 2 }) {
  const sk = new THREE.Shape(nokta.map(([z, yy]) => new THREE.Vector2(z, yy)));
  for (const s of [1, -1]) {
    const geo = new THREE.ExtrudeGeometry(sk, { depth: kal, bevelEnabled: pah > 0, bevelThickness: pah, bevelSize: pah, bevelSegments: seg, curveSegments: 4 });
    // şekil (z, y, kalınlık) → gövde (x, y, z): x = x0 + kalınlık
    const mat = new THREE.Matrix4().set(0, 0, 1, x0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1);
    // panelin kendi ortası etrafında: toe > 0 önü dışa açar, egik > 0 üstü içe yatırır
    const zc = nokta.reduce((a, q) => a + q[0], 0) / nokta.length, yc = nokta.reduce((a, q) => a + q[1], 0) / nokta.length;
    const don = new THREE.Matrix4().makeTranslation(x0, yc, zc)
      .multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0, toe, egik, 'YXZ')))
      .multiply(new THREE.Matrix4().makeTranslation(-x0, -yc, -zc));
    const ayna = new THREE.Matrix4().makeScale(s, 1, 1);
    geoYaz(y, geo, ayna.multiply(don).multiply(mat), { desen, renk, m });
  }
  return y;
}

// =============================================================================================
// Teker: telli jant, göbek, tek disk (dalgalı), arka dişli; kabaralı arazi lastiği — merkez orijinde, eksen X
// =============================================================================================
function enduroTeker(L, { R, rJant, lastikEn, jantEn, tac, on }) {
  const y = new Yigin();
  y.ince = L >= 2;
  const seg = [18, 28, 40][L];
  const kab = 0.0125; // kabara yüksekliği
  const Rk = R - kab; // gövde (karkas) yarıçapı
  // karkas
  const yarim = lastikEn / 2, jy = jantEn / 2;
  const aMax = Math.asin(Math.min(0.97, (yarim - 0.004) / tac));
  const prof = [[-jy - 0.004, rJant + 0.004], [-yarim + 0.003, rJant + 0.03], [-yarim, rJant + 0.05]];
  const tsay = [5, 8, 12][L];
  for (let i = 0; i <= tsay; i++) { const a = -aMax + 2 * aMax * i / tsay; prof.push([tac * Math.sin(a), Rk - tac + tac * Math.cos(a)]); }
  prof.push([yarim, rJant + 0.05], [yarim - 0.003, rJant + 0.03], [jy + 0.004, rJant + 0.004]);
  y.ayar(LASTIK_R, M.LASTIK);
  dondur(y, prof, seg, { yumusak: true });
  // kabaralar: orta sıra, omuz sıraları (yarım adım kaydırılmış), yan kabaralar
  const N = on ? [22, 30, 34][L] : [26, 34, 40][L];
  const kabara = (alfa, fi, kx, kc) => {
    const sa = Math.sin(alfa), ca = Math.cos(alfa), sf = Math.sin(fi), cf = Math.cos(fi);
    const r0 = Rk - tac + tac * ca, x0 = tac * sa;
    const nrm = new THREE.Vector3(sa, ca * cf, ca * sf), tx = new THREE.Vector3(ca, -sa * cf, -sa * sf), tz = new THREE.Vector3(0, -sf, cf);
    const p = new THREE.Vector3(x0, r0 * cf, r0 * sf).addScaledVector(nrm, kab * 0.5);
    const mat = new THREE.Matrix4().makeBasis(tx, nrm, tz).setPosition(p);
    y.yKutu(0, 0, 0, kx, kab, kc, 0.0018, 1, mat);
  };
  y.ayar('#18191b', M.LASTIK);
  const omuz = aMax * 0.55, yan = aMax * 0.92;
  for (let i = 0; i < N; i++) {
    const f = (i / N) * Math.PI * 2, fy = f + Math.PI / N;
    if (i % 2 === 0) kabara(0, f, on ? 0.034 : 0.05, 0.02);
    else for (const s of [-1, 1]) kabara(s * omuz * 0.5, f, 0.018, 0.02);
    if (L >= 1) for (const s of [-1, 1]) kabara(s * omuz, fy, 0.02, 0.02);
    for (const s of [-1, 1]) kabara(s * yan, i % 2 ? f : fy, 0.018, 0.022);
  }
  // jant çemberi (siyah eloksal, U kesit)
  const jprof = [
    [-jy - 0.004, rJant + 0.007, JANT_R, M.JANT_KOYU], [-jy, rJant + 0.007, JANT_R, M.JANT_KOYU], [-jy, rJant - 0.004, JANT_R, M.JANT_KOYU],
    [jy, rJant - 0.004, JANT_R, M.JANT_KOYU], [jy, rJant + 0.007, JANT_R, M.JANT_KOYU], [jy + 0.004, rJant + 0.007, CELIK, M.ALU],
    [jy + 0.004, rJant - 0.018, JANT_R, M.JANT_KOYU], [0, rJant - 0.024, JANT_R, M.JANT_KOYU], [-jy - 0.004, rJant - 0.018, CELIK, M.ALU], [-jy - 0.004, rJant + 0.007, CELIK, M.ALU],
  ];
  dondur(y, jprof, seg);
  // göbek ve flanşlar
  const gx = on ? 0.048 : 0.06;
  y.ayar(ALU_R, M.ALU_MAT);
  silindir(y, [-gx, 0, 0], [gx, 0, 0], 0.03, [8, 12, 16][L]);
  for (const s of [-1, 1]) silindir(y, [s * (gx - 0.008), 0, 0], [s * gx, 0, 0], 0.048, [10, 14, 20][L]);
  y.ayar(CELIK, M.ALU);
  silindir(y, [-gx - 0.012, 0, 0], [gx + 0.012, 0, 0], 0.012, 8);
  // teller: 36, iki flanştan çapraz (teğet) örülü
  y.ayar('#b9bdc3', M.ALU);
  const tel = 36, rFl = 0.044, rUc = rJant - 0.02;
  for (let i = 0; i < tel; i++) {
    const s = i % 2 ? 1 : -1, yonu = (i >> 1) % 2 ? 1 : -1;
    const fh = (i / tel) * Math.PI * 2, fr = fh + yonu * 0.55;
    const a = [s * (gx - 0.004), rFl * Math.cos(fh), rFl * Math.sin(fh)], b = [s * 0.006, rUc * Math.cos(fr), rUc * Math.sin(fr)];
    supur(y, [a, b], () => [0.0019, 0.0019, 2], L >= 2 ? 4 : 3, { kapak: false });
    if (L >= 1) { const n = ekle(b, birim(fark(b, a)), -0.012); silindir(y, n, ekle(b, birim(fark(b, a)), 0.004), 0.0034, 4); }
  }
  // disk: dalgalı kenarlı (petal), delikli görünüş
  const disk = (x, rI, rD, dalga) => {
    const t = 0.0025, n = dalga * 6, Rd = (f) => rD + 0.0055 * Math.cos(f * dalga);
    y.ayar('#8f949a', M.DISK);
    for (let i = 0; i < n; i++) {
      const f0 = (i / n) * Math.PI * 2, f1 = ((i + 1) / n) * Math.PI * 2;
      const p = (xx, r, f) => [xx, r * Math.cos(f), r * Math.sin(f)];
      for (const s of [-1, 1]) duzDortlu(y, p(x + s * t, rI, f0), p(x + s * t, Rd(f0), f0), p(x + s * t, Rd(f1), f1), p(x + s * t, rI, f1), [s, 0, 0]);
      const fm = (f0 + f1) / 2;
      duzDortlu(y, p(x - t, Rd(f0), f0), p(x + t, Rd(f0), f0), p(x + t, Rd(f1), f1), p(x - t, Rd(f1), f1), [0, Math.cos(fm), Math.sin(fm)]);
    }
    if (L >= 1) {
      y.ayar('#1c1d20', M.SIYAH);
      const ns = L >= 2 ? 24 : 12;
      for (const s of [-1, 1]) for (let i = 0; i < ns; i++) {
        const f = (i / ns) * Math.PI * 2, r = rI + (rD - rI) * (i % 2 ? 0.35 : 0.65), h = 0.0038;
        const xx = x + s * (t + 0.0004), cf = Math.cos(f), sf = Math.sin(f), tf = [-sf, cf];
        const p = (a2, b2) => [xx, r * cf + a2 * cf + b2 * tf[0], r * sf + a2 * sf + b2 * tf[1]];
        duzDortlu(y, p(-h, -h), p(h, -h), p(h, h), p(-h, h), [s, 0, 0]);
      }
    }
    y.ayar(ALU_R, M.ALU_MAT);
    for (let i = 0; i < 5; i++) {
      const f = (i / 5) * Math.PI * 2;
      supur(y, [[x * 0.7, 0.04 * Math.cos(f), 0.04 * Math.sin(f)], [x, (rI + 0.003) * Math.cos(f + 0.1), (rI + 0.003) * Math.sin(f + 0.1)]], () => [0.008, 0.004, 3], 4, { yukari: [1, 0, 0] });
    }
  };
  if (on) disk(0.062, 0.1, 0.135, 12);
  else {
    disk(-0.07, 0.075, 0.11, 10);
    // arka dişli (sol, 50 diş, turuncu eloksal)
    y.ayar(TURUNCU, M.ALU_MAT);
    const dis = 50, xd = 0.078, t = 0.0028, rr = 0.112, ri = 0.07;
    for (let i = 0; i < dis * 2; i++) {
      const f0 = (i / (dis * 2)) * Math.PI * 2, f1 = ((i + 1) / (dis * 2)) * Math.PI * 2, r0 = i % 2 ? rr : rr + 0.008, r1 = i % 2 ? rr + 0.008 : rr;
      const p = (xx, r, f) => [xx, r * Math.cos(f), r * Math.sin(f)];
      for (const s of [-1, 1]) duzDortlu(y, p(xd + s * t, ri, f0), p(xd + s * t, r0, f0), p(xd + s * t, r1, f1), p(xd + s * t, ri, f1), [s, 0, 0]);
      duzDortlu(y, p(xd - t, r0, f0), p(xd + t, r0, f0), p(xd + t, r1, f1), p(xd - t, r1, f1), [0, Math.cos((f0 + f1) / 2), Math.sin((f0 + f1) / 2)]);
    }
    for (let i = 0; i < 6; i++) {
      const f = (i / 6) * Math.PI * 2;
      supur(y, [[xd * 0.75, 0.045 * Math.cos(f), 0.045 * Math.sin(f)], [xd, 0.074 * Math.cos(f), 0.074 * Math.sin(f)]], () => [0.012, 0.004, 3], 4, { yukari: [1, 0, 0] });
    }
  }
  return y;
}

// =============================================================================================
// Model
// =============================================================================================
export function enduroOlustur(sec = {}, bilgi = null) {
  const mobil = !!sec.mobil;
  const sade = sec.ic === false;
  const L = sade ? (mobil ? 0 : 1) : (mobil ? 1 : 2);
  const renk = sec.renk ?? bilgi?.varsayilanRenk ?? '#e2671b';
  const plakaYazi = sec.plaka ?? bilgi?.varsayilanPlaka ?? '04 EN 450';
  const { lamba, boyaM, ayrM, camM } = motorMalzemeleri(renk, sade, mobil, { siyah: [0.018, 0.019, 0.021], parlak: false });

  const boya = new Yigin(), ustBoya = new Yigin(), govde = new Yigin(), ustY = new Yigin(), altY = new Yigin(), salY = new Yigin();
  for (const y of [govde, ustY, altY, salY]) y.ince = L >= 2;
  boya.ayar('#ffffff', [0, 0]); ustBoya.ayar('#ffffff', [0, 0]);
  const SEG = [6, 8, 12][L];

  // ön takım çerçevesi (yerel y = direksiyon ekseni)
  const dirMat = new THREE.Matrix4().compose(new THREE.Vector3(...DIR_O), new THREE.Quaternion().setFromEuler(new THREE.Euler(-TIRNAK, 0, 0)), new THREE.Vector3(1, 1, 1));
  const dirTers = dirMat.clone().invert();
  const dirQ = new THREE.Quaternion().setFromRotationMatrix(dirTers);
  const yer = (p) => { const v = new THREE.Vector3(...p).applyMatrix4(dirTers); return [v.x, v.y, v.z]; }; // gövde → ön takım yerel
  const aksY = -T_O;

  // ============================ 1) PLASTİKLER (gövde rengi, altları siyah desen) ============================
  // radyatör kanatları: depo yanlarından aşağı-öne, önde dışa açılır
  panel(boya, [[0.435, 0.95], [0.37, 1.07], [0.10, 1.05], [-0.01, 0.94], [0.09, 0.80], [0.21, 0.655], [0.385, 0.665], [0.455, 0.80]],
    { x0: 0.14, toe: 0.09, egik: 0.1, kal: 0.01, desen: (p) => 0.735 + 0.25 * (0.45 - p[2]) - p[1] });
  // kanatlarda beyaz numara alanı izlenimi yok; üstte ince siyah şerit
  // yan paneller (sele altı)
  panel(boya, [[-0.1, 0.932], [-0.58, 0.948], [-0.6, 0.885], [-0.42, 0.775], [-0.2, 0.75], [-0.1, 0.815]],
    { x0: 0.124, toe: 0.025, kal: 0.009, desen: (p) => 0.795 - p[1] });
  // arka çamurluk: selenin altından yukarı uzanan ince kanat
  supur(boya, yumusakYol([[0, 0.93, -0.50], [0, 0.945, -0.72], [0, 0.975, -0.92], [0, 1.012, -1.1]], [6, 10, 16][L]), (t) => [kar(0.105, 0.05, t), 0.011, 3.5], SEG + 4, { yukari: [0, 1, 0] });
  // ön çamurluk (alt maşaya bağlı, yüksek): ön takımda
  {
    const yol = yumusakYol([[0, 0.865, 1.115], [0, 0.93, 0.93], [0, 0.955, 0.74], [0, 0.945, 0.56], [0, 0.915, 0.47]], [6, 10, 16][L]).map(yer);
    supur(ustBoya, yol, (t) => [kar(0.06, 0.074, Math.sin(t * Math.PI)), 0.011, 3.5], SEG + 4, { yukari: new THREE.Vector3(0, 1, 0).applyQuaternion(dirQ).toArray() });
  }
  // far maskesi (çatal borularının önünde, tırnak açısıyla eğik)
  const maskeO = aksNokta(0.80, 0, CATAL_OFS + 0.105);
  const maskeMat = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...D_EKSEN), new THREE.Vector3(...N_EKSEN)).setPosition(new THREE.Vector3(...maskeO));
  const maskeYer = (u, w, d = 0) => { const v = new THREE.Vector3(u, w, d).applyMatrix4(maskeMat).applyMatrix4(dirTers); return [v.x, v.y, v.z]; };
  {
    const sk = new THREE.Shape([[-0.1, -0.13], [0.1, -0.13], [0.118, 0.05], [0.07, 0.165], [-0.07, 0.165], [-0.118, 0.05]].map(([a, b]) => new THREE.Vector2(a, b)));
    const geo = new THREE.ExtrudeGeometry(sk, { depth: 0.01, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.005, bevelSegments: 2, curveSegments: 4 });
    geo.translate(0, 0, -0.012);
    geoYaz(ustBoya, geo, dirTers.clone().multiply(maskeMat), { desen: (p) => -1 });
    void 0;
  }
  // ön takım yerelinde maske ekseni dönüşü (yerel → maske)
  const maskeQ = new THREE.Quaternion().setFromRotationMatrix(dirTers.clone().multiply(maskeMat));
  const maskeE = new THREE.Euler().setFromQuaternion(maskeQ);
  {
    // LED far: iki katlı lens, çevresinde gündüz ışığı çerçevesi
    ustY.ayar('#0a0b0c', M.PARLAK_SIYAH);
    kutuM(ustY, maskeYer(0, -0.03, 0.002), [0.15, 0.15, 0.014], 0.02, [maskeE.x, maskeE.y, maskeE.z], 2);
    ustY.ayar('#e6eef8', M.LENS, K.FAR);
    kutuM(ustY, maskeYer(0, 0.0, 0.01), [0.115, 0.05, 0.006], 0.012, [maskeE.x, maskeE.y, maskeE.z], 2);
    kutuM(ustY, maskeYer(0, -0.063, 0.01), [0.115, 0.05, 0.006], 0.012, [maskeE.x, maskeE.y, maskeE.z], 2);
    ustY.ayar('#f4f8ff', M.LED, K.GUNDUZ);
    for (const s of [1, -1]) kutuM(ustY, maskeYer(s * 0.068, -0.03, 0.011), [0.007, 0.13, 0.005], 0.003, [maskeE.x, maskeE.y, maskeE.z], 1);
    kutuM(ustY, maskeYer(0, 0.037, 0.011), [0.13, 0.007, 0.005], 0.003, [maskeE.x, maskeE.y, maskeE.z], 1);
    // ön sinyaller (maskenin alt yanlarında)
    for (const s of [1, -1]) {
      ustY.ayar(PLASTIK, M.PLASTIK);
      silindir(ustY, maskeYer(s * 0.09, -0.1, -0.01), maskeYer(s * 0.15, -0.105, 0.0), 0.006, 6);
      ustY.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG);
      silindir(ustY, maskeYer(s * 0.15, -0.105, 0.0), maskeYer(s * 0.175, -0.105, 0.002), 0.01, 8, 0.008);
    }
  }
  const farNoktalari = [maskeYer(0, -0.035, 0.03)].map((p) => { const v = new THREE.Vector3(...p).applyMatrix4(dirMat); return { x: v.x, y: v.y, z: v.z }; });

  // ============================ 2) DEPO, SELE ============================
  {
    const T = { yt: egri([[0.04, 1.0], [0.18, 1.045], [0.32, 1.062], [0.42, 1.04]]), w: egri([[0.04, 0.10], [0.18, 0.125], [0.32, 0.11], [0.42, 0.08]]) };
    const F = (z, v) => { const zz = sinir(z, 0.065, 0.395); const k = z > 0.395 ? ucK(z, 0.395, 0.42, 2.2) : ucK(-z, -0.065, -0.04, 2.2); const yt = T.yt(z); const [x, yy] = yariKesit(T.w(zz), yt, yt - 0.05, 0.86, 2.4, 2, v); const yc = (yt + 0.86) / 2; return [x * k, yc + (yy - yc) * k, z]; };
    const zs = [...ucSatirlari(0.395, 0.42, 2.2, 3), ...satirlar(0.395, 0.065, [0.08, 0.05, 0.035][L]).slice(1, -1), ...ucSatirlari(0.065, 0.04, 2.2, 3).reverse()];
    govde.ayar('#1d1f22', [0.4, 0.05]);
    yuzeyYaz(govde, F, (z) => [0, 0.92, sinir(z, 0.1, 0.36)], zs, () => 0, () => 1, [6, 10, 14][L], () => ['#1d1f22', [0.4, 0.05]]);
    const k0 = F(0.33, 0);
    govde.ayar('#c4c8cd', M.ALU);
    silindir(govde, [0, k0[1] - 0.003, 0.33], [0, k0[1] + 0.012, 0.33], 0.034, [8, 12, 18][L]);
    govde.ayar('#25272b', M.SIYAH);
    silindir(govde, [0, k0[1], 0.33], [0, k0[1] + 0.016, 0.33], 0.024, [8, 12, 18][L]);
  }
  {
    const S = {
      yt: egri([[-0.745, 0.962], [-0.5, 0.968], [-0.2, 0.962], [0.02, 0.968], [0.14, 1.012], [0.26, 1.062]]),
      w: egri([[-0.745, 0.07], [-0.55, 0.105], [-0.25, 0.122], [0.02, 0.118], [0.16, 0.085], [0.26, 0.055]]),
    };
    const z0 = -0.745, z1 = 0.26, e = 0.03;
    const F = (z, v) => { const zz = sinir(z, z0 + e, z1 - e); const k = z > zz ? ucK(z, z1 - e, z1, 2.6) : ucK(-z, -(z0 + e), -z0, 2.6); const yt = S.yt(z); const [x, yy] = yariKesit(S.w(zz), yt, yt - 0.028, yt - 0.1, 3.4, 2.4, v); const yc = yt - 0.05; return [x * k, yc + (yy - yc) * k, z]; };
    const zs = [...ucSatirlari(z1 - e, z1, 2.6, 3), ...satirlar(z1 - e, z0 + e, [0.1, 0.06, 0.035][L]).slice(1, -1), ...ucSatirlari(z0 + e, z0, 2.6, 3).reverse()];
    yuzeyYaz(govde, F, (z) => [0, S.yt(z) - 0.06, sinir(z, z0 + 0.06, z1 - 0.06)], zs, () => 0, () => 0.9, [6, 10, 14][L],
      (z, v) => (v < 0.3 ? ['#1a1b1e', M.ALCANTARA] : ['#141518', [0.78, 0]]));
  }

  // ============================ 3) ŞASİ, MOTOR, EGZOZ, AYAKLIKLAR ============================
  {
    govde.ayar(SASI_R, M.SATEN);
    const r = 0.016;
    // ön borular: direksiyon kafasından motorun önüne, karter altından iki beşik
    for (const s of [1, -1]) {
      supur(govde, yumusakYol([[0, 1.0, 0.38], [s * 0.03, 0.82, 0.41], [s * 0.05, 0.56, 0.43], [s * 0.06, 0.36, 0.33], [s * 0.065, 0.31, 0.12], [s * 0.075, 0.33, -0.06], [s * 0.09, 0.44, -0.12]], [6, 10, 14][L]), () => [r, r, 2], SEG, { kapak: false });
      // üst kirişler: kafadan depo altından pivota
      supur(govde, yumusakYol([[s * 0.03, 1.02, 0.36], [s * 0.1, 0.97, 0.22], [s * 0.115, 0.86, 0.02], [s * 0.105, 0.62, -0.1], [s * 0.095, 0.47, -0.12]], [6, 10, 14][L]), (t) => [kar(0.016, 0.019, t), kar(0.024, 0.03, t), 3], SEG, { kapak: false });
      // arka alt şasi (alüminyum)
      govde.ayar(ALU_R, M.ALU_MAT);
      supur(govde, [[s * 0.112, 0.86, 0.0], [s * 0.1, 0.9, -0.62]], () => [0.011, 0.016, 3], SEG);
      supur(govde, [[s * 0.1, 0.58, -0.12], [s * 0.1, 0.88, -0.5]], () => [0.01, 0.01, 2], SEG);
      govde.ayar(SASI_R, M.SATEN);
      // pivot plakası
      kutuM(govde, [s * 0.1, 0.48, -0.12], [0.02, 0.1, 0.09], 0.02, [0, 0, 0]);
    }
    silindir(govde, ekle(DIR_O, D_EKSEN, -0.075), ekle(DIR_O, D_EKSEN, 0.075), 0.03, SEG + 2);
    // motor: tek silindir
    govde.ayar(MOTOR_R, M.SIYAH);
    kutuM(govde, [0, 0.47, 0.12], [0.2, 0.24, 0.36], 0.05, [0, 0, 0], 2);
    kutuM(govde, [0, 0.69, 0.22], [0.12, 0.24, 0.13], 0.025, [-0.25, 0, 0], 2);
    govde.ayar('#8c3a12', M.SATEN);
    kutuM(govde, [0, 0.825, 0.265], [0.15, 0.075, 0.17], 0.025, [-0.25, 0, 0], 2); // supap kapağı
    govde.ayar(MAGNEZ, M.SATEN);
    silindir(govde, [-0.1, 0.44, 0.1], [-0.125, 0.44, 0.1], 0.085, SEG + 6, 0.078);  // debriyaj kapağı (sağ)
    silindir(govde, [0.1, 0.46, 0.2], [0.12, 0.46, 0.2], 0.07, SEG + 6, 0.064);     // ateşleme kapağı (sol)
    silindir(govde, [0.1, 0.45, -0.04], [0.112, 0.45, -0.04], 0.045, SEG + 4, 0.04); // ön dişli kapağı
    // radyatörler (kanatların içinde) ve hortum
    for (const s of [1, -1]) {
      govde.ayar('#141517', M.DOKULU);
      kutuM(govde, [s * 0.11, 0.8, 0.33], [0.045, 0.24, 0.15], 0.01, [-0.1, s * -0.12, 0]);
      govde.ayar('#2a2c30', M.ALU_MAT);
      kutuM(govde, [s * 0.112, 0.8, 0.41], [0.05, 0.25, 0.012], 0.004, [-0.1, s * -0.12, 0]);
    }
    // karter koruması (alüminyum)
    govde.ayar('#b9bdc2', M.ALU_MAT);
    supur(govde, yumusakYol([[0, 0.305, -0.06], [0, 0.3, 0.12], [0, 0.32, 0.3], [0, 0.42, 0.42], [0, 0.52, 0.45]], [5, 8, 10][L]), () => [0.118, 0.006, 6], SEG + 2, { yukari: [0, 1, 0] });
    for (const s of [1, -1]) kutuM(govde, [s * 0.112, 0.35, 0.13], [0.006, 0.09, 0.36], 0.003, [0, 0, 0]);
    // egzoz: başlık silindirin önünden sağa kıvrılır, kanadın altından geriye ve yukarı susturucuya
    govde.ayar('#a89a8a', M.SATEN);
    supur(govde, yumusakYol([[0, 0.8, 0.37], [-0.02, 0.7, 0.46], [-0.07, 0.55, 0.45], [-0.115, 0.47, 0.31], [-0.128, 0.48, 0.1], [-0.14, 0.53, -0.1], [-0.15, 0.62, -0.3]], [8, 12, 18][L]), () => [0.019, 0.019, 2], SEG, { kapak: false });
    govde.ayar(CELIK, M.ALU);
    const sus = yumusakYol([[-0.152, 0.62, -0.3], [-0.163, 0.68, -0.55], [-0.17, 0.74, -0.78]], 4);
    supur(govde, sus, () => [0.046, 0.052, 2.6], SEG + 4, { yukari: [0, 1, 0] });
    govde.ayar('#202226', M.ALU_MAT);
    supur(govde, [[-0.17, 0.74, -0.775], [-0.171, 0.745, -0.805]], () => [0.04, 0.046, 2.6], SEG + 4, { yukari: [0, 1, 0] });
    govde.ayar('#0a0a0b', M.SIYAH);
    silindir(govde, [-0.171, 0.745, -0.8], [-0.171, 0.747, -0.815], 0.016, SEG);
    // arka amortisör (motorun arkasında, turuncu yay)
    govde.ayar(ALTIN, M.ALU);
    silindir(govde, [0, 0.5, -0.22], [0, 0.9, -0.1], 0.02, SEG);
    govde.ayar(TURUNCU, M.SATEN);
    if (L >= 1) {
      const yay = []; const a = [0, 0.56, -0.2], b = [0, 0.84, -0.115];
      for (let i = 0; i <= 70; i++) { const t = i / 70, f = t * Math.PI * 2 * 9; yay.push(ekle([0.034 * Math.cos(f), 0, 0.034 * Math.sin(f)], [kar(a[0], b[0], t), kar(a[1], b[1], t), kar(a[2], b[2], t)])); }
      supur(govde, yay, () => [0.006, 0.006, 2], 6, { kapak: false });
    }
    govde.ayar('#1c1d20', M.ALU_MAT);
    silindir(govde, [0, 0.86, -0.105], [0, 0.9, -0.095], 0.04, SEG + 2); // gaz haznesi
    // ayaklıklar: geniş dişli basamaklar, vites (sol) ve fren (sağ) pedalı
    for (const s of [1, -1]) {
      govde.ayar('#2c2e32', M.ALU_MAT);
      kutuM(govde, [s * 0.15, 0.45, -0.1], [0.02, 0.07, 0.06], 0.006, [0, 0, 0]);
      govde.ayar(CELIK, M.ALU);
      kutuM(govde, [s * 0.21, 0.43, -0.105], [0.09, 0.018, 0.055], 0.004, [0, 0, 0]);
      govde.ayar('#5b5f65', M.ALU);
      for (let i = 0; i < 4; i++) kutuM(govde, [s * (0.175 + i * 0.022), 0.441, -0.105], [0.004, 0.006, 0.056], 0.001, [0, 0, 0], 1);
      govde.ayar('#9ea3a9', M.ALU);
      supur(govde, [[s * 0.16, 0.43, -0.1], [s * 0.17, 0.44, 0.02], [s * 0.18, 0.46, 0.08]], () => [0.008, 0.007, 3], 4);
      silindir(govde, [s * 0.17, 0.465, 0.08], [s * 0.215, 0.465, 0.08], 0.008, 6);
    }
    // arka stop, plaka askısı, arka sinyaller
    govde.ayar('#2a0708', M.LENS);
    kutuM(govde, [0, 0.978, -0.88], [0.07, 0.03, 0.05], 0.01, [0.2, 0, 0]);
    govde.ayar('#ff2a22', M.LED, K.STOP);
    kutuM(govde, [0, 0.974, -0.905], [0.06, 0.02, 0.008], 0.004, [0.2, 0, 0]);
    govde.ayar(PLASTIK, M.PLASTIK);
    supur(govde, [[0, 0.95, -0.86], [0, 0.87, -0.93]], () => [0.05, 0.006, 3], 4, { yukari: [0, 0.7, -0.7] });
    kutuM(govde, [0, 0.82, -0.96], [0.18, 0.135, 0.01], 0.005, [0.35, 0, 0]);
    govde.ayar('#ffffff', M.LED, K.PLAKA);
    kutuM(govde, [0, 0.9, -0.93], [0.03, 0.006, 0.01], 0.002, [0.35, 0, 0]);
    for (const s of [1, -1]) {
      govde.ayar(PLASTIK, M.PLASTIK);
      silindir(govde, [s * 0.04, 0.9, -0.93], [s * 0.1, 0.905, -0.94], 0.005, 6);
      govde.ayar('#ff9a1e', M.LED, s > 0 ? K.SOL : K.SAG);
      silindir(govde, [s * 0.1, 0.905, -0.94], [s * 0.125, 0.905, -0.94], 0.009, 8, 0.007);
    }
  }
  const stopNoktalari = [{ x: 0.02, y: 0.975, z: -0.92 }, { x: -0.02, y: 0.975, z: -0.92 }];

  // ============================ 4) ÖN TAKIM ============================
  const tp = (x, t, oz = CATAL_OFS) => [x, aksY + t, oz]; // çatal ekseninde (yerel), t: akstan
  const elcikYerel = [];
  {
    const y = ustY;
    // dış borular (turuncu eloksal kelepçeli, gri) ve maşalar
    y.ayar('#2f3236', M.SATEN);
    for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.44), tp(s * CATAL_X, 0.9), 0.027, SEG + 4);
    y.ayar(TURUNCU, M.ALU);
    for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.9), tp(s * CATAL_X, 0.925), 0.018, SEG + 2);
    y.ayar(TURUNCU, M.ALU_MAT);
    y.yKutu(0, aksY + 0.70, -0.004, 0.25, 0.04, 0.075, 0.015, 2);
    y.yKutu(0, aksY + 0.875, -0.004, 0.245, 0.032, 0.072, 0.012, 2);
    // gidon kelepçeleri (yükseltici) ve kalın gidon, orta ped
    y.ayar('#1c1d20', M.ALU_MAT);
    for (const s of [1, -1]) silindir(y, [s * 0.04, aksY + 0.89, -0.01], [s * 0.04, aksY + 0.95, -0.03], 0.017, 8);
    const g = (x, yy, z) => yer([x, yy, z]);
    const gidon = [g(-0.41, 1.217, 0.287), g(-0.25, 1.207, 0.318), g(-0.1, 1.193, 0.345), g(0, 1.192, 0.348), g(0.1, 1.193, 0.345), g(0.25, 1.207, 0.318), g(0.41, 1.217, 0.287)];
    y.ayar('#3a3d42', M.ALU_MAT);
    supur(y, yumusakYol(gidon, 16), (t) => { const r = 0.0112 + 0.0032 * Math.max(0, 1 - Math.abs(t - 0.5) / 0.3); return [r, r, 2]; }, SEG);
    y.ayar('#1f2023', M.YUMUSAK);
    kutuM(y, g(0, 1.212, 0.346), [0.12, 0.035, 0.04], 0.012, [0, 0, 0]);
    for (const s of [1, -1]) {
      const i0 = g(s * 0.27, 1.21, 0.31), i1 = g(s * 0.395, 1.216, 0.29);
      const dir = birim(fark(i1, i0));
      y.ayar('#1b1c1e', M.DOKULU);
      silindir(y, i0, ekle(i0, dir, 0.125), 0.017, SEG + 2);
      elcikYerel.push(Object.assign(ekle(i0, dir, 0.06), { eksen: dir }));
      y.ayar('#151618', M.PLASTIK);
      kutuM(y, ekle(i0, dir, -0.025), [0.045, 0.045, 0.05], 0.012, [0, 0, 0]);
      // manet
      const on = new THREE.Vector3(0, 0, 1).applyQuaternion(dirQ), onY = [on.x, on.y, on.z];
      y.ayar('#b9bdc2', M.ALU);
      supur(y, [ekle(i0, onY, 0.03), ekle(ekle(i0, onY, 0.05), dir, 0.06), ekle(ekle(i0, onY, 0.04), dir, 0.13)], () => [0.008, 0.004, 3], 4);
      // küçük yuvarlak ayna
      y.ayar('#151618', M.PLASTIK);
      const ay = g(s * 0.3, 1.39, 0.29);
      supur(y, [ekle(i0, dir, -0.04), g(s * 0.27, 1.3, 0.3), ay], () => [0.006, 0.006, 2], 5);
      kutuM(y, ay, [0.1, 0.06, 0.03], 0.025, [0, 0, 0], L >= 2 ? 3 : 2);
      y.ayar('#5a6672', M.KROM);
      kutuM(y, ekle(ay, new THREE.Vector3(0, 0, -1).applyQuaternion(dirQ).toArray(), 0.016), [0.088, 0.048, 0.004], 0.02, [0, 0, 0], 2);
      // el koruması (gövde renginde kalkan + alüminyum çubuk)
      const kor = yumusakYol([g(s * 0.2, 1.2, 0.335), g(s * 0.255, 1.235, 0.41), g(s * 0.36, 1.24, 0.405), g(s * 0.425, 1.22, 0.335), g(s * 0.418, 1.217, 0.29)], 10);
      y.ayar('#9ea3a9', M.ALU);
      supur(y, kor, () => [0.007, 0.007, 2], 6);
      supur(ustBoya, kor.slice(2, 10).map((p) => ekle(p, [0, 0, 0])), () => [0.006, 0.045, 3], 4, { yukari: new THREE.Vector3(0, 1, 0).applyQuaternion(dirQ).toArray() });
    }
  }
  // alt: iç borular, çatal korumaları, aks ayakları, kaliper (sol), fren hortumu
  {
    const y = altY;
    y.ayar('#c9a64e', M.SATEN);
    for (const s of [1, -1]) silindir(y, tp(s * CATAL_X, 0.07), tp(s * CATAL_X, 0.5), 0.0225, SEG + 2);
    for (const s of [1, -1]) {
      y.ayar('#121315', M.PLASTIK);
      y.yKutu(s * CATAL_X, aksY + 0.25, CATAL_OFS + 0.024, 0.052, 0.3, 0.026, 0.012, 2);
      y.ayar('#1c1d20', M.ALU_MAT);
      y.yKutu(s * CATAL_X, aksY + 0.04, CATAL_OFS - 0.004, 0.048, 0.15, 0.058, 0.016, 2);
      y.ayar('#c4c8cd', M.ALU);
      silindir(y, [s * (CATAL_X + 0.022), aksY, CATAL_OFS], [s * (CATAL_X + 0.03), aksY, CATAL_OFS], 0.015, 8);
    }
    // kaliper (sol, diskin arka kenarında)
    const a = (200 * Math.PI) / 180, r = 0.118;
    const gC = new THREE.Vector3(0.062, R_ON + r * Math.sin(a), ON_AKS + r * Math.cos(a)).applyMatrix4(dirTers);
    const tgY = new THREE.Vector3(0, Math.cos(a), -Math.sin(a)).applyQuaternion(dirQ);
    const ge = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tgY));
    y.ayar('#2a2c30', M.KALIPER);
    kutuM(y, [gC.x, gC.y, gC.z], [0.042, 0.09, 0.045], 0.012, [ge.x, ge.y, ge.z], 2);
    y.ayar('#1c1d20', M.ALU_MAT);
    supur(y, [[gC.x, gC.y, gC.z], tp(CATAL_X, 0.05, CATAL_OFS - 0.02)], () => [0.008, 0.011, 3], 4);
    y.ayar('#121315', M.SIYAH);
    supur(y, yumusakYol([[gC.x, gC.y + 0.04, gC.z - 0.01], tp(CATAL_X - 0.035, 0.25, -0.035), tp(CATAL_X - 0.04, 0.55, -0.04)], 8), () => [0.005, 0.005, 2], 5, { kapak: false });
  }

  // ============================ 5) SALINCAK ============================
  const pv = (p) => [p[0] - PIVOT[0], p[1] - PIVOT[1], p[2] - PIVOT[2]];
  {
    const y = salY;
    y.ayar(ALU_R, M.ALU_MAT);
    for (const s of [1, -1]) {
      supur(y, yumusakYol([[s * 0.09, 0.48, -0.12], [s * 0.098, 0.44, -0.4], [s * 0.1, 0.35, -0.73]], [5, 8, 12][L]).map(pv), (t) => [kar(0.02, 0.017, t), kar(0.05, 0.03, t), 4], SEG);
      y.ayar('#1c1d20', M.ALU_MAT);
      y.yKutu(...pv([s * 0.1, R_ARKA, ARKA_AKS + 0.01]), 0.026, 0.04, 0.06, 0.008, 2);
      y.ayar(ALU_R, M.ALU_MAT);
    }
    silindir(y, pv([-0.11, 0.48, -0.12]), pv([0.11, 0.48, -0.12]), 0.032, SEG + 2);
    y.yKutu(...pv([0, 0.45, -0.3]), 0.18, 0.04, 0.05, 0.012, 2);
    // bağlantı (link) ve amortisör alt kulağı
    y.ayar('#2a2c30', M.ALU_MAT);
    supur(y, [pv([0, 0.42, -0.2]), pv([0, 0.38, -0.3])], () => [0.03, 0.02, 3], 6);
    // zincir (sol), zincir kızağı
    if (L >= 1) {
      const xz = 0.078, onD = [0.45, -0.04], rOn = 0.035, arD = [R_ARKA, ARKA_AKS], rAr = 0.113;
      const dz = arD[1] - onD[1], dy = arD[0] - onD[0], Ld = Math.hypot(dz, dy), nrm = [-dz / Ld, dy / Ld];
      for (const s of [1, -1]) {
        const a = [onD[0] + nrm[0] * s * rOn, onD[1] + nrm[1] * s * rOn], b = [arD[0] + nrm[0] * s * rAr, arD[1] + nrm[1] * s * rAr];
        const n = L >= 2 ? 40 : 16;
        for (let i = 0; i < n; i++) {
          y.ayar(i % 2 ? '#3c3e42' : '#222326', M.ALU_MAT);
          const p0 = [xz, kar(a[0], b[0], i / n), kar(a[1], b[1], i / n)], p1 = [xz, kar(a[0], b[0], (i + 1) / n), kar(a[1], b[1], (i + 1) / n)];
          supur(y, [pv(p0), pv(p1)], () => [0.007, 0.006, 4], 4, { yukari: [0, nrm[0] * s, nrm[1] * s], kapak: false });
        }
      }
      y.ayar('#111214', M.PLASTIK);
      supur(y, [pv([0.09, 0.5, -0.16]), pv([0.092, 0.47, -0.4])], () => [0.012, 0.012, 4], 4);
      supur(y, [pv([0.08, 0.31, -0.48]), pv([0.08, 0.23, -0.6])], () => [0.01, 0.03, 3], 4);
    }
    // arka kaliper (sağ) ve disk koruması
    y.ayar('#2a2c30', M.KALIPER);
    y.yKutu(...pv([-0.072, R_ARKA - 0.095, ARKA_AKS + 0.03]), 0.04, 0.05, 0.07, 0.012, 2);
    y.ayar('#121315', M.PLASTIK);
    y.yKutu(...pv([-0.085, R_ARKA - 0.09, ARKA_AKS + 0.04]), 0.008, 0.08, 0.11, 0.01, 2);
  }
  govde.ayar('#2a2c30', M.ALU_MAT);
  silindir(govde, [0.072, 0.45, -0.04], [0.084, 0.45, -0.04], 0.038, SEG + 4); // ön dişli

  // ============================ 6) YAN SEHPA ============================
  const sehpaPivot = [0.1, 0.4, -0.04], sehpaAyak = [0.36, 0.08, 0.02];
  const sehpaBoy = Math.hypot(sehpaAyak[0] - sehpaPivot[0], sehpaAyak[1] - sehpaPivot[1], sehpaAyak[2] - sehpaPivot[2]);
  const sehpaY = new Yigin(); sehpaY.ince = L >= 2;
  sehpaY.ayar('#1a1b1e', M.ALU_MAT);
  supur(sehpaY, [[0, 0, 0], [0, -sehpaBoy + 0.01, 0]], (t) => [kar(0.012, 0.009, t), kar(0.012, 0.009, t), 2], 6);
  sehpaY.yKutu(0, -sehpaBoy + 0.005, 0.01, 0.03, 0.01, 0.05, 0.004, 1);

  // ============================ 7) TEKERLER VE BİRLEŞTİRME ============================
  const onTekerY = enduroTeker(L, { R: R_ON, rJant: JANT_ON, lastikEn: 0.092, jantEn: 0.04, tac: TAC_ON, on: true });
  const arkaTekerY = enduroTeker(L, { R: R_ARKA, rJant: JANT_ARKA, lastikEn: 0.142, jantEn: 0.056, tac: TAC_ARKA, on: false });

  return motorBirlestir({
    ad: 'enduro', sec, bilgi, mobil, sade, L, plakaYazi, mal: { lamba, boyaM, ayrM, camM },
    yigin: { boya, govde, ustY, altY, salY, onTekerY, arkaTekerY, sehpaY, camKose: [], ustBoya },
    olc: {
      onAks: ON_AKS, arkaAks: ARKA_AKS, rOn: R_ON, rArka: R_ARKA, rOrt: R_ORT, tirnak: TIRNAK, dirO: DIR_O, pivot: PIVOT, aksY, catalOfs: CATAL_OFS,
      tac: (TAC_ON + TAC_ARKA) / 2, goz: GOZ, sehpaPivot, sehpaAcik: fark(sehpaAyak, sehpaPivot), sehpaBoy,
      plakaMerkez: [0, 0.82, -0.957], plakaEgim: 0.35, plakaBoyut: [0.16, 0.12],
      gostM: [0, 1.214, 0.402], gostN: birim([0, 0.75, -0.66]), gostEbeveyn: 'dir',
      catalSinir: [-0.06, 0.2], salSinir: [-0.15, 0.3],
    },
    farNoktalari, stopNoktalari, elcikYerel, surusVarsayilan: ENDURO_SURUS, sesProfili: 'enduro',
    surucuDuzen: {
      sele: [0, 1.045, -0.21], basamak: [0.212, 0.44, -0.105], ayakYer: [0.34, 0.06, 0.0],
      egim: { pelvis: 0.1, spine_01: 0.14, spine_02: 0.08, spine_03: 0.05, neck_01: -0.18, head: -0.14 }, tuck: 0.08, kask: 'kros',
    },
  });
}
