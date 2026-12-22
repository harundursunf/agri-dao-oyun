// Çamur ve su sıçraması: tekerden fırlayan ıslak çamur topakları, su damlaları ve patinajda çamur perdesi. Tek çizim:
// örneklenmiş dörtgenler kameraya döner ve hız yönünde uzar (hareket bulanıklığı); ışık sahnenin ışığıyla
// (MeshStandardMaterial: güneş, gök, gece farları), ıslak parlaklık. Şekiller kodla çizilen 4x2 atlasta (düzensiz topak,
// damla, saçaklı perde). Yere düşen parça yok olur (isteğe bağlı yereDustu(x, z, tur) çağrılır).
import * as THREE from './lib/three.module.js';

function atlasCiz() {
  const W = 512, H = 256, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  let tohum = 11; const r = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
  const lekeYol = (R, n, puruz) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI * 2, rr = R * (1 - puruz / 2 + r() * puruz); if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); };
  if ('filter' in g) g.filter = 'blur(1.5px)';
  for (let k = 0; k < 8; k++) {
    g.save(); g.translate((k % 4) * 128 + 64, Math.floor(k / 4) * 128 + 64); g.fillStyle = '#fff';
    if (k < 5) { // topak: düzensiz yuvarlak, çevresinde küçük damlacıklar
      const R = 26 + r() * 10; lekeYol(R, 16, 0.45);
      for (let i = 0; i < 3 + k; i++) { const a = r() * 6.28, d = R * (1.05 + r() * 0.45); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2.5 + r() * 6, 0, 6.28); g.fill(); }
    } else if (k < 7) { // damla: yuvarlak baş, sivri kuyruk (uzunluğu hız yönünde)
      g.beginPath(); g.arc(0, 18, 20, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(-15, 10); g.quadraticCurveTo(0, -60, 0, -56); g.quadraticCurveTo(0, -60, 15, 10); g.fill();
    } else { // perde: geniş, saçaklı, delikli leke
      lekeYol(40, 28, 0.6);
      for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 40 + r() * 18; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2 + r() * 5, 0, 6.28); g.fill(); }
      g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
      for (let i = 0; i < 5; i++) { g.beginPath(); g.arc((r() - 0.5) * 40, (r() - 0.5) * 40, 3 + r() * 6, 0, 6.28); g.fill(); }
    }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2;
  return t;
}

// TUR: 0 çamur topağı (koyu, ıslak), 1 su damlası (açık, çok parlak), 2 çamur perdesi (geniş, kısa ömürlü), 3 sulu çamur
const RENK = [[0.075, 0.052, 0.034], [0.34, 0.32, 0.29], [0.085, 0.06, 0.04], [0.2, 0.16, 0.12], [0.72, 0.81, 0.94]]; // 4: dişten kopan kar
const PUR = [0.3, 0.06, 0.34, 0.14];

export function camurSicramaKur(sahne, { mobil = false, kap = mobil ? 320 : 1100, yerY = null, yereDustu = null } = {}) {
  const atlas = atlasCiz();
  const taban = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = taban.index; g.setAttribute('position', taban.attributes.position); g.setAttribute('normal', taban.attributes.normal);
  const PB = new Float32Array(kap * 4), VY = new Float32Array(kap * 4), HT = new Float32Array(kap * 4);
  const aPB = new THREE.InstancedBufferAttribute(PB, 4).setUsage(THREE.DynamicDrawUsage);
  const aVY = new THREE.InstancedBufferAttribute(VY, 4).setUsage(THREE.DynamicDrawUsage);
  const aHT = new THREE.InstancedBufferAttribute(HT, 4).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('iPB', aPB); g.setAttribute('iVY', aVY); g.setAttribute('iHT', aHT);
  g.instanceCount = 0;
  const omur = new Float32Array(kap), yas = new Float32Array(kap);

  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3, metalness: 0, alphaTest: 0.45 });
  m.alphaToCoverage = !mobil;
  m.onBeforeCompile = (s) => {
    s.uniforms.uSpAtlas = { value: atlas };
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 iPB; attribute vec4 iVY; attribute vec4 iHT;
      varying vec2 vSpUv; varying vec2 vSpQ; varying vec3 vSpRenk; varying float vSpPur;`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal = vec3(0.0, 0.0, 1.0); // kameraya bakar')
      .replace('#include <project_vertex>', `
      vec4 mvPosition = viewMatrix * vec4(iPB.xyz, 1.0);
      vec3 spV = (viewMatrix * vec4(iVY.xyz, 0.0)).xyz;
      float spL = length(spV.xy);
      vec2 spX = spL > 0.01 ? spV.xy / spL : vec2(0.0, 1.0);
      vec2 spY = vec2(spX.y, -spX.x); // dönme (yansıma değil: köşe sırası korunur, yüz kameraya bakar)
      float spBoy = iPB.w * (1.0 - 0.45 * smoothstep(0.65, 1.0, iVY.w)); // ömrünün sonunda küçülür
      float spUz = spBoy + min(spL * 0.02, spBoy * 3.0); // hız yönünde uzar
      mvPosition.xy += spX * position.y * spUz + spY * position.x * spBoy;
      gl_Position = projectionMatrix * mvPosition;
      if (-mvPosition.z < 0.35) gl_Position = vec4(0.0, 0.0, -2.0, 1.0); // göze çok yakın (kabin): çizme
      vSpQ = position.xy * 2.0;
      vSpUv = (vec2(mod(iHT.x, 4.0), floor(iHT.x / 4.0)) + position.xy + 0.5) / vec2(4.0, 2.0);
      vSpRenk = iHT.yzw; vSpPur = iVY.w;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform sampler2D uSpAtlas; varying vec2 vSpUv; varying vec2 vSpQ; varying vec3 vSpRenk; varying float vSpPur;`)
      .replace('#include <map_fragment>', `float spA = texture2D(uSpAtlas, vec2(vSpUv.x, 1.0 - vSpUv.y)).r;
      diffuseColor.rgb = vSpRenk; diffuseColor.a = spA;`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
      normal = normalize(vec3(vSpQ * 0.9, 1.0)); // yuvarlak topak: kenara doğru yana bakar (ıslak parıltı)`);
  };
  m.customProgramCacheKey = () => 'camurSicrama1';
  const mesh = new THREE.Mesh(g, m); mesh.name = 'camur_sicrama'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.visible = false;
  sahne.add(mesh);

  let n = 0, kare = 0;
  // tek parça: konum, hız, { tur, boy, omur }
  function yay(x, y, z, vx, vy, vz, tur = 0, boy = 0.06, om = 1.4) {
    let i = n;
    if (n >= kap) i = Math.floor(Math.random() * kap); else n++;
    PB[i * 4] = x; PB[i * 4 + 1] = y; PB[i * 4 + 2] = z; PB[i * 4 + 3] = boy;
    VY[i * 4] = vx; VY[i * 4 + 1] = vy; VY[i * 4 + 2] = vz; VY[i * 4 + 3] = 0;
    const rk = RENK[tur] ?? RENK[0], ton = 0.8 + Math.random() * 0.4;
    HT[i * 4] = tur === 1 || tur === 3 ? 5 + Math.floor(Math.random() * 2) : tur === 2 ? 7 : Math.floor(Math.random() * 5);
    HT[i * 4 + 1] = rk[0] * ton; HT[i * 4 + 2] = rk[1] * ton; HT[i * 4 + 3] = rk[2] * ton;
    omur[i] = om * (0.75 + Math.random() * 0.5); yas[i] = 0;
    mesh.visible = true;
  }
  const kopyala = (a, b) => { for (let k = 0; k < 4; k++) { PB[a * 4 + k] = PB[b * 4 + k]; VY[a * 4 + k] = VY[b * 4 + k]; HT[a * 4 + k] = HT[b * 4 + k]; } omur[a] = omur[b]; yas[a] = yas[b]; };
  // carpar(x, y, z): parça bir şeye (araç gövdesi) çarptıysa true döner, parça yok olur
  function guncelle(dt, carpar = null) {
    if (!n) { mesh.visible = false; return; }
    kare++;
    for (let i = 0; i < n; i++) {
      yas[i] += dt;
      const tur = HT[i * 4] >= 5 && HT[i * 4] < 7 ? 1 : HT[i * 4] === 7 ? 2 : 0;
      let olu = yas[i] >= omur[i];
      if (!olu) {
        const hava = tur === 2 ? 2.2 : tur === 1 ? 0.6 : 0.25; // perde hava direnciyle çabuk yavaşlar
        const k = Math.exp(-hava * dt);
        VY[i * 4] *= k; VY[i * 4 + 2] *= k; VY[i * 4 + 1] = VY[i * 4 + 1] * k - 9.8 * dt;
        PB[i * 4] += VY[i * 4] * dt; PB[i * 4 + 1] += VY[i * 4 + 1] * dt; PB[i * 4 + 2] += VY[i * 4 + 2] * dt;
        VY[i * 4 + 3] = yas[i] / omur[i];
        if (carpar && carpar(PB[i * 4], PB[i * 4 + 1], PB[i * 4 + 2], tur, PB[i * 4 + 3])) olu = true;
        if (!olu && yerY && VY[i * 4 + 1] < 0 && (i + kare) % 3 === 0) {
          const y = yerY(PB[i * 4], PB[i * 4 + 2]);
          if (PB[i * 4 + 1] < y) { olu = true; yereDustu?.(PB[i * 4], PB[i * 4 + 2], tur, PB[i * 4 + 3]); }
        }
      }
      if (olu) { n--; if (i < n) { kopyala(i, n); i--; } }
    }
    g.instanceCount = n;
    aPB.needsUpdate = true; aVY.needsUpdate = true; aHT.needsUpdate = true;
  }
  return { mesh, yay, guncelle, get sayi() { return n; }, temizle() { n = 0; g.instanceCount = 0; mesh.visible = false; } };
}
