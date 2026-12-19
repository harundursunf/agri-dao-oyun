// Ayak izleri (av sahası): oyuncunun bot izi, geyiğin çatal toynak izi, tavşanın "Y" biçimli izi (iki uzun arka ayak önde,
// iki küçük ön ayak arkada). Yere, yüzey eğimine oturur; zemine göre belirginlik: karda koyu mavi-gri çukur, çamurda ve
// toprakta koyu bası, çim ve yaprak döküntüsünde hafif. Zamanla silikleşir (karda geç, çimde çabuk; kar yağarken kapanır).
// Tür başına tek InstancedMesh (3 çizim); her izin saydamlığı örnek niteliğiyle (iAlfa) solar.
import * as THREE from './lib/three.module.js';
import { ortamIsigi } from './av-agac.js';

const R = Math.random;
function doku(ciz, w = 64, h = 128) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
  g.filter = 'blur(1.5px)'; ciz(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const elips = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2); g.fill(); };
// bot: taban (önde geniş, ortada bel), ayrı topuk, taban dişleri (açık çizgiler)
const BOT = (g, w, h) => {
  g.fillStyle = 'rgba(255,255,255,0.95)';
  elips(g, w * 0.5, h * 0.3, w * 0.36, h * 0.24); elips(g, w * 0.5, h * 0.5, w * 0.27, h * 0.14); elips(g, w * 0.5, h * 0.8, w * 0.3, h * 0.15);
  g.globalCompositeOperation = 'destination-out'; g.filter = 'none'; g.fillStyle = 'rgba(0,0,0,0.45)';
  for (let i = 0; i < 7; i++) g.fillRect(w * 0.2, h * (0.12 + i * 0.06), w * 0.6, h * 0.018);
  for (let i = 0; i < 3; i++) g.fillRect(w * 0.26, h * (0.72 + i * 0.06), w * 0.48, h * 0.018);
};
// geyik: iki yarım böbrek biçimli tırnak (uçta sivri), arkada iki küçük mahmuz izi (yumuşak zeminde)
const TOYNAK = (g, w, h) => {
  g.fillStyle = 'rgba(255,255,255,0.4)'; elips(g, w * 0.5, h * 0.45, w * 0.46, h * 0.4); // basının çevresinde çöken kar/toprak
  g.fillStyle = 'rgba(255,255,255,1)';
  for (const s of [-1, 1]) {
    g.beginPath(); g.moveTo(w * 0.5 + s * w * 0.02, h * 0.06);
    g.bezierCurveTo(w * 0.5 + s * w * 0.48, h * 0.16, w * 0.5 + s * w * 0.46, h * 0.66, w * 0.5 + s * w * 0.2, h * 0.76);
    g.bezierCurveTo(w * 0.5 + s * w * 0.03, h * 0.76, w * 0.5 + s * w * 0.02, h * 0.4, w * 0.5 + s * w * 0.02, h * 0.06); g.fill();
    g.globalAlpha = 0.45; elips(g, w * 0.5 + s * w * 0.22, h * 0.88, w * 0.07, h * 0.05); g.globalAlpha = 1;
  }
};
// tavşan patisi: yumuşak oval, önde dört parmak ucu
const PATI = (g, w, h) => {
  g.fillStyle = 'rgba(255,255,255,0.95)';
  elips(g, w * 0.5, h * 0.6, w * 0.32, h * 0.34);
  for (let i = 0; i < 4; i++) elips(g, w * (0.3 + i * 0.13), h * 0.2 - Math.abs(i - 1.5) * h * 0.02, w * 0.07, h * 0.07);
};
// kan damlası: düzensiz kenarlı ana damla, çevresinde sıçrantılar
const KAN = (g, w, h) => {
  g.fillStyle = 'rgba(255,255,255,0.95)';
  elips(g, w * 0.5, h * 0.5, w * 0.2, h * 0.17, R());
  for (let i = 0; i < 9; i++) { const a = R() * 6.28, r = (0.18 + R() * 0.25) * w; elips(g, w * 0.5 + Math.cos(a) * r, h * 0.5 + Math.sin(a) * r, w * (0.02 + R() * 0.05), h * (0.02 + R() * 0.04)); }
};
// teker izi: lastik deseni (ok biçimli diş blokları), kenarlarda taşan toprak sırtı (açık), ortada çukur (koyu)
const TEKER = (g, w, h) => {
  g.filter = 'none';
  g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(w * 0.08, 0, w * 0.84, h);           // çukurun tabanı
  g.fillStyle = 'rgba(255,255,255,0.95)';
  for (let i = 0; i < 8; i++) { // ok biçimli diş izleri
    const y = (i / 8) * h;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(w / 2, y + h * 0.02); g.lineTo(w / 2 + s * w * 0.4, y + h * 0.07); g.lineTo(w / 2 + s * w * 0.4, y + h * 0.1); g.lineTo(w / 2, y + h * 0.05); g.closePath(); g.fill(); }
  }
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.65)'; // kenar sırtları: kenarda daha soluk (açık toprak sırtı renkle ayrılır)
  g.fillRect(0, 0, w * 0.06, h); g.fillRect(w * 0.94, 0, w * 0.06, h);
};
const TURLER = { bot: BOT, toynak: TOYNAK, pati: PATI, kan: KAN, teker: TEKER };
// zemine göre belirginlik (karda, çamurda çok; çim ve yaprakta az)
export const IZ_GUC = { kar: 1.0, camur: 0.85, cakil: 0.45, yaprak: 0.42, kuru: 0.38, cim: 0.28 };
const KAR_BUYUT = 1.3; // kar izi genişletir (kenarlar çöker)
const OMUR = { kar: 600, camur: 360, cakil: 180, yaprak: 150, kuru: 150, cim: 110 }; // sn

// turler: yalnız bu iz türleri (ör. arazi aracı için ['teker']); kap: tür başına kapasite
export function ayakIziKur(sahne, zemin, { mobil = false, turler = null, kap = {}, ad = 'av_ayak_izleri' } = {}) {
  const grup = new THREE.Group(); grup.name = ad;
  const KAP = { bot: mobil ? 90 : 200, toynak: mobil ? 160 : 400, pati: mobil ? 120 : 280, kan: mobil ? 120 : 260, teker: mobil ? 900 : 2600, ...kap };
  const izler = {};
  for (const [tur, ciz] of Object.entries(TURLER)) {
    if (turler && !turler.includes(tur)) continue;
    const m = ortamIsigi(new THREE.MeshStandardMaterial({ map: tur === 'kan' ? doku(ciz, 64, 64) : tur === 'teker' ? doku(ciz, 64, 256) : doku(ciz), transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }), 1.3);
    m.onBeforeCompile = ((eski) => (s, r) => {
      eski?.(s, r);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float iAlfa;\nvarying float vAlfa;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlfa = iAlfa;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vAlfa;').replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.a *= vAlfa;');
    })(m.onBeforeCompile);
    const kc = m.customProgramCacheKey?.bind(m); m.customProgramCacheKey = () => (kc ? kc() : '') + 'ayakIzi';
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); // yere yatık: yerel +z ileri
    const alfa = new THREE.InstancedBufferAttribute(new Float32Array(KAP[tur]), 1); alfa.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iAlfa', alfa);
    const im = new THREE.InstancedMesh(geo, m, KAP[tur]);
    im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(KAP[tur] * 3).fill(0.3), 3);
    im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.renderOrder = 1; im.name = 'av_iz_' + tur;
    grup.add(im);
    izler[tur] = { im, alfa, sira: 0, dolu: 0, yas: new Float32Array(KAP[tur]).fill(1e9), omur: new Float32Array(KAP[tur]).fill(1), guc: new Float32Array(KAP[tur]) };
  }
  sahne.add(grup);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _n = new THREE.Vector3(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _y = new THREE.Vector3(0, 1, 0);
  const yerY = (x, z) => Math.max(zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z), zemin.gorunurY?.(x, z) ?? -1e9); // yolda kaplamanın üstü
  const RENK = { kar: [0.2, 0.25, 0.38], camur: [0.16, 0.12, 0.08], cakil: [0.24, 0.2, 0.16], yaprak: [0.18, 0.14, 0.09], kuru: [0.22, 0.15, 0.08], cim: [0.17, 0.19, 0.1] }; // karda gölgeli mavi-gri çukur
  let karYagisi = 0;

  // tur: bot | toynak | pati · (x, z) izin merkezi · yon: ilerleme yönü · en/boy (m) · zeminTur: kar, camur, cakil, yaprak, kuru, cim
  // ek: { guc (zemin belirginliği yerine), renk [r, g, b], omur sn } (teker çamur taşıyınca asfaltta çamurlu iz)
  function birak(tur, x, z, yon, en, boy, zeminTur = 'cim', ek = null) {
    const Z = izler[tur]; if (!Z) return;
    const kan = tur === 'kan', guc = ek?.guc ?? (kan ? (zeminTur === 'kar' ? 1 : 0.9) : IZ_GUC[zeminTur] ?? 0.3); if (guc < 0.05) return;
    const i = Z.sira; Z.sira = (Z.sira + 1) % Z.yas.length; Z.dolu = Math.min(Z.yas.length, Z.dolu + 1);
    const e = 0.4, gx = (yerY(x + e, z) - yerY(x - e, z)) / (2 * e), gz = (yerY(x, z + e) - yerY(x, z - e)) / (2 * e);
    _n.set(-gx, 1, -gz).normalize();
    _q.setFromUnitVectors(_y, _n); _q2.setFromAxisAngle(_y, yon + (R() - 0.5) * 0.12); _q.multiply(_q2);
    const k = zeminTur === 'kar' && !kan && tur !== 'teker' ? KAR_BUYUT : 1;
    _m.compose(_p.set(x, yerY(x, z) + 0.05, z), _q, _s.set(en * k * (0.92 + R() * 0.16), 1, boy * k * (0.94 + R() * 0.12)));
    Z.im.setMatrixAt(i, _m); Z.im.count = Z.dolu; Z.im.instanceMatrix.needsUpdate = true;
    const c = ek?.renk ?? (kan ? (zeminTur === 'kar' ? [0.62, 0.03, 0.03] : [0.3, 0.025, 0.02]) : RENK[zeminTur] ?? RENK.cim); Z.im.instanceColor.array.set(c, i * 3); Z.im.instanceColor.needsUpdate = true;
    Z.yas[i] = 0; Z.omur[i] = ek?.omur ?? (kan ? 900 : tur === 'teker' ? (OMUR[zeminTur] ?? 150) * 2 : OMUR[zeminTur] ?? 150); Z.guc[i] = guc;
    Z.alfa.array[i] = guc; Z.alfa.needsUpdate = true;
  }
  let sayac = 0, zeminSesi = null;
  return {
    grup, birak,
    set zeminTurBul(f) { zeminSesi = f; },
    // kan damlası (x, z, boy m): yaralı hayvanın izi; zemine göre renk (karda parlak)
    kan(x, z, boy = 0.08) { birak('kan', x, z, R() * 6.283, boy, boy * (0.8 + R() * 0.4), zeminSesi?.(x, z) ?? 'cim'); },
    karYagiyor(v) { karYagisi = v; }, // 0..1: yağarken izler daha çabuk kapanır
    // oyuncunun bot izi: adım (sol/sağ), yön, zemin
    adim(x, z, yon, sag, zeminTur) {
      const yx = Math.cos(yon), yz = -Math.sin(yon), o = sag ? -0.16 : 0.16;
      birak('bot', x + yx * o, z + yz * o, yon + (sag ? -0.08 : 0.08), 0.13, 0.31, zeminTur); // ayak ucu hafif dışa
    },
    guncelle(dt) { // saniyede iki kez solma
      sayac += dt; if (sayac < 0.5) return; const d = sayac; sayac = 0;
      for (const Z of Object.values(izler)) {
        let degisti = false;
        for (let i = 0; i < Z.dolu; i++) {
          if (Z.yas[i] > 1e8) continue;
          Z.yas[i] += d * (1 + karYagisi * 4);
          const a = Z.guc[i] * Math.max(0, 1 - Z.yas[i] / Z.omur[i]);
          if (Math.abs(Z.alfa.array[i] - a) > 0.005) { Z.alfa.array[i] = a; degisti = true; }
        }
        if (degisti) Z.alfa.needsUpdate = true;
      }
    },
  };
}
