// Mermi izleri ve isabet parçacıkları (av sahası). Kodla üretilen dokular; dış resim yok.
//  · İz (çıkartma): ağaçta kıymıklı kurşun deliği, toprakta krater, karda delik ve saçılan toprak, taşta açık renkli yonga.
//    Yüzey normaline oturur, kalır; tür başına sabit havuz (en eskisinin yerine yenisi). Gölge alır, gök ışığına uyar.
//  · Parçacık: tür başına kıymık/toprak/kar tozu/taş tozu ve kıvılcım; boyu, saydamlığı tek tek (özel gölgelendirici, tek çizim).
import * as THREE from './lib/three.module.js';
import { ortamIsigi } from './av-agac.js';

const R = Math.random;
function doku(ciz) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
  ciz(g, 64, 64);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const yildiz = (g, cx, cy, r0, r1, n, renk) => { // düzensiz yıldız (kıymık, çatlak)
  g.fillStyle = renk; g.beginPath();
  for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + R() * 0.15, r = i % 2 ? r0 * (0.6 + R() * 0.5) : r1 * (0.55 + R() * 0.6); const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; i ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.closePath(); g.fill();
};
const leke = (g, cx, cy, r, renk, a = 1) => { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, r); gr.addColorStop(0, renk.replace('A', a)); gr.addColorStop(1, renk.replace('A', 0)); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); };

const DOKULAR = {
  agac: (g, c) => { // kabukta kurşun deliği: açılmış açık renk odun (kıymıklı), ortada koyu delik
    leke(g, c, c, 60, 'rgba(40,28,18,A)', 0.45);
    yildiz(g, c, c, 24, 50, 9, '#e8d6ae');
    yildiz(g, c, c, 15, 32, 7, '#d9bf8c');
    for (let i = 0; i < 10; i++) { const a = R() * 6.28, r = 20 + R() * 26; g.strokeStyle = 'rgba(235,215,175,0.9)'; g.lineWidth = 2 + R() * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 10, c + Math.sin(a) * 10); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); g.stroke(); }
    leke(g, c, c, 16, 'rgba(25,15,8,A)', 1); g.fillStyle = '#120a05'; g.beginPath(); g.arc(c, c, 8, 0, 6.28); g.fill();
  },
  toprak: (g, c) => { // toprakta küçük krater ve etrafa saçılmış topraklar
    leke(g, c, c, 62, 'rgba(48,36,24,A)', 0.75);
    for (let i = 0; i < 40; i++) { const a = R() * 6.28, r = 18 + R() * 42; g.fillStyle = `rgba(${55 + R() * 30},${40 + R() * 20},${25 + R() * 12},${0.5 + R() * 0.5})`; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 1.5 + R() * 4, 0, 6.28); g.fill(); }
    leke(g, c, c, 26, 'rgba(22,15,9,A)', 0.95); g.fillStyle = 'rgba(12,8,5,0.95)'; g.beginPath(); g.arc(c, c, 9, 0, 6.28); g.fill();
  },
  kar: (g, c) => { // karda delik; altındaki toprak saçılmış, ışınsal izler
    for (let i = 0; i < 16; i++) { const a = R() * 6.28, r = 30 + R() * 30; g.strokeStyle = `rgba(90,70,50,${0.25 + R() * 0.35})`; g.lineWidth = 2 + R() * 4; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r); g.stroke(); }
    for (let i = 0; i < 30; i++) { const a = R() * 6.28, r = 14 + R() * 46; g.fillStyle = `rgba(80,62,44,${0.3 + R() * 0.5})`; g.beginPath(); g.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, 1 + R() * 3, 0, 6.28); g.fill(); }
    leke(g, c, c, 24, 'rgba(70,58,46,A)', 0.8); g.fillStyle = 'rgba(30,24,18,0.95)'; g.beginPath(); g.arc(c, c, 10, 0, 6.28); g.fill();
  },
  tas: (g, c) => { // taşta yonga: açık gri kırık yüzey, ortada çukur, ince çatlaklar
    leke(g, c, c, 58, 'rgba(70,68,64,A)', 0.35);
    yildiz(g, c, c, 22, 40, 8, '#cfcbc3');
    yildiz(g, c, c, 12, 22, 6, '#e2ded6');
    g.strokeStyle = 'rgba(40,38,36,0.7)'; g.lineWidth = 1.5;
    for (let i = 0; i < 6; i++) { const a = R() * 6.28; g.beginPath(); g.moveTo(c, c); let x = c, y = c; for (let k = 0; k < 4; k++) { x += Math.cos(a + (R() - 0.5)) * 12; y += Math.sin(a + (R() - 0.5)) * 12; g.lineTo(x, y); } g.stroke(); }
    leke(g, c, c, 10, 'rgba(45,43,40,A)', 1);
  },
  sacma: (g, c) => { // saçma deseni: ortada sık, kenarda seyrek küçük delikler (her birinin çevresi hafif açık)
    for (let i = 0; i < 70; i++) {
      const a = R() * 6.28, r = Math.min(58, Math.abs((R() + R() + R() - 1.5)) * 52), x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
      leke(g, x, y, 3.2, 'rgba(205,190,160,A)', 0.55); g.fillStyle = 'rgba(14,10,7,0.95)'; g.beginPath(); g.arc(x, y, 1.3 + R() * 0.6, 0, 6.28); g.fill();
    }
  },
};
const BOY = { agac: 0.12, toprak: 0.26, kar: 0.34, tas: 0.13, sacma: 0.6 }; // m

// Parçacık: konum, hız, renk, boy, ömür; gölgelendiricide yumuşak daire, uzaklığa göre boy
const PV = `attribute float aBoy; attribute float aAlfa; attribute vec3 aRenk; uniform float uOlcek; varying float vAlfa; varying vec3 vRenk;
void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aBoy * uOlcek / max(0.1, -mv.z); vAlfa = aAlfa; vRenk = aRenk; }`;
const PF = `uniform float uIsik; varying float vAlfa; varying vec3 vRenk;
void main() { vec2 p = gl_PointCoord - 0.5; float d = dot(p, p); if (d > 0.25) discard; float a = vAlfa * smoothstep(0.25, 0.1, d);
  gl_FragColor = vec4(vRenk * (vAlfa > 1.5 ? 1.0 : uIsik), min(1.0, a));
#include <colorspace_fragment>
}`;

export function izSistemiKur(sahne, { mobil = false } = {}) {
  const grup = new THREE.Group(); grup.name = 'av_izler';
  const KAP = mobil ? 28 : 64;
  const izler = {};
  for (const tur of Object.keys(DOKULAR)) {
    const m = ortamIsigi(new THREE.MeshStandardMaterial({ map: doku(DOKULAR[tur]), transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), 1.2);
    const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m, KAP);
    im.count = 0; im.frustumCulled = false; im.receiveShadow = true; im.renderOrder = 2; im.name = 'av_iz_' + tur;
    grup.add(im); izler[tur] = { im, sira: 0, dolu: 0 };
  }
  // parçacıklar
  const N = mobil ? 220 : 480;
  const pos = new Float32Array(N * 3).fill(-1e5), vel = new Float32Array(N * 3), renk = new Float32Array(N * 3), boy = new Float32Array(N), alfa = new Float32Array(N), omur = new Float32Array(N), omur0 = new Float32Array(N), buyu = new Float32Array(N), yer = new Float32Array(N), ag = new Float32Array(N), kivilcim = new Uint8Array(N);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aRenk', new THREE.BufferAttribute(renk, 3));
  geo.setAttribute('aBoy', new THREE.BufferAttribute(boy, 1)); geo.setAttribute('aAlfa', new THREE.BufferAttribute(alfa, 1));
  const pm = new THREE.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: { uOlcek: { value: 600 }, uIsik: { value: 1 } }, transparent: true, depthWrite: false });
  const noktalar = new THREE.Points(geo, pm); noktalar.frustumCulled = false; noktalar.renderOrder = 3; noktalar.name = 'av_parcacik';
  grup.add(noktalar);
  sahne.add(grup);
  let sira = 0, canli = 0;
  const _c = new THREE.Color(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _n = new THREE.Vector3(), _z = new THREE.Vector3(0, 0, 1), _s = new THREE.Vector3(), _p = new THREE.Vector3();

  function parcacik(px, py, pz, vx, vy, vz, hex, b, o, { buyume = 0, agirlik = 1, zeminY = -1e9, kiv = false } = {}) {
    const i = sira; sira = (sira + 1) % N;
    b *= buyume ? 1.5 : kiv ? 1.3 : 1.7; buyume *= 1.5; // oyunda seçilsin: gerçek boyuttan biraz iri
    pos[i * 3] = px; pos[i * 3 + 1] = py; pos[i * 3 + 2] = pz; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    _c.set(hex); const v = 0.85 + R() * 0.3; renk[i * 3] = _c.r * v; renk[i * 3 + 1] = _c.g * v; renk[i * 3 + 2] = _c.b * v;
    boy[i] = b; omur[i] = omur0[i] = o; buyu[i] = buyume; ag[i] = agirlik; yer[i] = zeminY; kivilcim[i] = kiv ? 1 : 0; alfa[i] = kiv ? 2 : 1;
    canli = Math.max(canli, 1);
  }
  // p: isabet noktası, n: yüzey normali, d: mermi yönü, tur: agac | toprak | kar | tas | metal | hayvan
  function patla(tur, p, n, d, zeminY = -1e9) {
    const sek = (k) => { // normal etrafında yansıyan, saçılan hız
      _n.copy(d).addScaledVector(n, -2 * d.dot(n)).multiplyScalar(0.35).addScaledVector(n, 0.8);
      return [_n.x * k + (R() - 0.5) * k * 0.9, _n.y * k + (R() - 0.2) * k * 0.7, _n.z * k + (R() - 0.5) * k * 0.9];
    };
    const yc = () => [p.x + n.x * 0.04, p.y + n.y * 0.04, p.z + n.z * 0.04];
    if (tur === 'agac') {
      for (let k = 0; k < 16; k++) { const [vx, vy, vz] = sek(3 + R() * 4); parcacik(...yc(), vx, vy, vz, k % 3 ? '#4a382a' : '#dcc7a0', 0.025 + R() * 0.03, 0.6 + R() * 0.6, { zeminY }); }
      for (let k = 0; k < 3; k++) { const [vx, vy, vz] = sek(0.6); parcacik(...yc(), vx, vy, vz, '#8a7558', 0.12, 0.7 + R() * 0.4, { buyume: 0.35, agirlik: -0.05 }); }
    } else if (tur === 'toprak' || tur === 'kar') {
      const kar = tur === 'kar';
      for (let k = 0; k < (kar ? 30 : 22); k++) { const [vx, vy, vz] = sek(2.5 + R() * 3.5); parcacik(...yc(), vx * 0.7, vy * 1.4, vz * 0.7, kar ? (k % 4 ? '#f4f7fb' : '#6e5a44') : (k % 2 ? '#5a4632' : '#3e3022'), 0.03 + R() * 0.04, 0.5 + R() * 0.6, { zeminY }); }
      for (let k = 0; k < (kar ? 6 : 5); k++) { const [vx, vy, vz] = sek(0.8); parcacik(...yc(), vx, vy * 0.8, vz, kar ? '#eef2f7' : '#7a6650', kar ? 0.22 : 0.16, 0.8 + R() * 0.6, { buyume: kar ? 0.7 : 0.5, agirlik: 0.08 }); }
    } else if (tur === 'tas' || tur === 'metal') {
      for (let k = 0; k < 9; k++) { const [vx, vy, vz] = sek(6 + R() * 6); parcacik(...yc(), vx, vy, vz, k % 2 ? '#ffe6a8' : '#fff4d6', 0.018 + R() * 0.012, 0.08 + R() * 0.14, { kiv: true, agirlik: 0.6 }); }
      if (tur === 'tas') {
        for (let k = 0; k < 10; k++) { const [vx, vy, vz] = sek(2 + R() * 3); parcacik(...yc(), vx, vy, vz, '#b8b3aa', 0.02 + R() * 0.03, 0.5 + R() * 0.5, { zeminY }); }
        for (let k = 0; k < 3; k++) { const [vx, vy, vz] = sek(0.5); parcacik(...yc(), vx, vy, vz, '#a8a39b', 0.14, 0.7, { buyume: 0.45, agirlik: -0.03 }); }
      }
    } else if (tur === 'tuy') { // vurulan keklik: havada ağır ağır süzülen tüyler
      for (let k = 0; k < 14; k++) parcacik(p.x + (R() - 0.5) * 0.15, p.y + (R() - 0.5) * 0.1, p.z + (R() - 0.5) * 0.15, d.x * 1.5 + (R() - 0.5) * 1.6, 0.3 + R() * 0.8, d.z * 1.5 + (R() - 0.5) * 1.6, k % 3 ? '#9a8f84' : k % 2 ? '#c9b89c' : '#5d5148', 0.025 + R() * 0.02, 2.2 + R() * 1.6, { agirlik: 0.035, zeminY });
    } else if (tur === 'hayvan') {
      for (let k = 0; k < 4; k++) { const [vx, vy, vz] = sek(0.6); parcacik(...yc(), vx, vy, vz, '#8a6a4a', 0.06, 0.4, { buyume: 0.2, agirlik: -0.02 }); }
    }
  }
  function iz(tur, p, n, boy = null) {
    const Z = izler[tur]; if (!Z) return;
    const i = Z.sira; Z.sira = (Z.sira + 1) % KAP; Z.dolu = Math.min(KAP, Z.dolu + 1);
    _n.copy(n).normalize();
    _q.setFromUnitVectors(_z, _n); _q2.setFromAxisAngle(_z, R() * Math.PI * 2); _q.multiply(_q2);
    const b = boy ?? BOY[tur] * (0.8 + R() * 0.45);
    _m.compose(_p.copy(p).addScaledVector(_n, 0.012), _q, _s.set(b, b, 1));
    Z.im.setMatrixAt(i, _m); Z.im.count = Z.dolu; Z.im.instanceMatrix.needsUpdate = true;
  }
  const _boyut = new THREE.Vector2();
  return {
    grup, patla, iz,
    guncelle(dt, kamera, renderer, isik = 1) {
      if (!canli) return;
      renderer.getDrawingBufferSize(_boyut);
      pm.uniforms.uOlcek.value = _boyut.y * 0.5 * kamera.projectionMatrix.elements[5];
      pm.uniforms.uIsik.value = isik;
      let say = 0;
      for (let i = 0; i < N; i++) {
        if (omur[i] <= 0) { if (alfa[i] !== 0) { alfa[i] = 0; pos[i * 3 + 1] = -1e5; } continue; }
        omur[i] -= dt; say++;
        const t = omur[i] / omur0[i];
        vel[i * 3 + 1] -= 9.8 * ag[i] * dt;
        const sur = Math.exp(-(buyu[i] > 0 ? 2.5 : 0.6) * dt); vel[i * 3] *= sur; vel[i * 3 + 2] *= sur;
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (pos[i * 3 + 1] < yer[i]) { pos[i * 3 + 1] = yer[i]; vel[i * 3] *= 0.3; vel[i * 3 + 1] = 0; vel[i * 3 + 2] *= 0.3; }
        if (buyu[i] > 0) { boy[i] += buyu[i] * dt; alfa[i] = 0.55 * t; }
        else alfa[i] = kivilcim[i] ? 2 : Math.min(1, t * 2.5);
      }
      canli = say;
      geo.attributes.position.needsUpdate = true; geo.attributes.aAlfa.needsUpdate = true; geo.attributes.aBoy.needsUpdate = true; geo.attributes.aRenk.needsUpdate = true;
    },
  };
}
