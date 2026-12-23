// İşlerde görünen küçük eşya: çay ocağı servisinin askılı tepsisi (kipler/yaya.js) ve köy minibüsü durağının tabelası (sofor.js).
// Kodla çizilir. Tepsi 3 çizim (bakır, porselen ve çay, cam), tabela durak başına 1 çizim. Bakmak için araclar/esya-studyo.mjs esya.
import * as THREE from './lib/three.module.js';

// köşe renkli parçaları tek geometride toplar
function yigin() {
  const P = [], N = [], C = [], U = [], c = new THREE.Color();
  return {
    ekle(g, renk, uv = null) {
      const q = g.index ? g.toNonIndexed() : g, p = q.attributes.position, n = q.attributes.normal, u = q.attributes.uv; c.set(renk);
      for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(c.r, c.g, c.b); const t = uv ? uv(u.getX(i), u.getY(i)) : [0.97, 0.03]; U.push(t[0], t[1]); }
      return this;
    },
    bitir() { const g = new THREE.BufferGeometry(); for (const [k, d, s] of [['position', P, 3], ['normal', N, 3], ['color', C, 3], ['uv', U, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(d, s)); return g; },
  };
}
const torna = (L, n) => new THREE.LatheGeometry(L.map(([r, y]) => new THREE.Vector2(r, y)), n);

// Askılı çay tepsisi: kenarı kıvrık bakır tepsi, üç kollu askı ve halka, altı ince belli bardak (tabak, kaşık), şekerlik.
// Merkez tepsinin ortası; askının tepesi y ≈ 0,215 (elin tuttuğu yer)
export function cayTepsisi({ mobil = false } = {}) {
  const n = mobil ? 14 : 28, y = yigin(), cam = yigin(), metal = yigin(), BAKIR = '#d9935f', KOYU = '#b9784c';
  metal.ekle(torna([[0, -0.008], [0.205, -0.008], [0.226, 0.004], [0.236, 0.022], [0.243, 0.026], [0.243, 0.030], [0.234, 0.028], [0.222, 0.010], [0.203, 0], [0.12, 0], [0.118, 0.002], [0.112, 0.002], [0.11, 0], [0, 0]], n), BAKIR);
  for (let i = 0; i < 3; i++) { // askı kolları: kenardan tepedeki halkaya
    const a = i / 3 * Math.PI * 2 + Math.PI / 2, e = new THREE.CatmullRomCurve3([[0.232, 0.024], [0.225, 0.10], [0.13, 0.168], [0.004, 0.187]].map(([r, h]) => new THREE.Vector3(Math.cos(a) * r, h, Math.sin(a) * r)));
    metal.ekle(new THREE.TubeGeometry(e, mobil ? 6 : 14, 0.0045, mobil ? 4 : 6), KOYU);
  }
  metal.ekle(new THREE.SphereGeometry(0.011, 8, 6).translate(0, 0.186, 0), KOYU).ekle(new THREE.TorusGeometry(0.017, 0.0038, mobil ? 4 : 6, mobil ? 8 : 16).translate(0, 0.206, 0), KOYU);
  const k = mobil ? 8 : 14, B = [[0.0185, 0], [0.0215, 0.004], [0.0225, 0.016], [0.0165, 0.036], [0.0175, 0.048], [0.0245, 0.074]];
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + 0.3, x = Math.cos(a) * 0.145, z = Math.sin(a) * 0.145, tas = (g) => g.translate(x, 0, z);
    y.ekle(tas(torna([[0, 0.0045], [0.024, 0.0045], [0.044, 0.011], [0.0465, 0.0125], [0.044, 0.0095], [0.026, 0.001]], k)), '#f3f1ec').ekle(tas(torna([[0.0405, 0.0106], [0.0438, 0.0119], [0.0438, 0.0122], [0.0405, 0.0109]], k)), '#b3261c');
    y.ekle(tas(torna([...B.slice(0, 5).map(([r, h]) => [r - 0.0022, h + 0.0075]), [0.0205, 0.067], [0, 0.067]], k)), '#7a1606'); // çay
    if (!mobil) metal.ekle(new THREE.BoxGeometry(0.004, 0.0016, 0.05).rotateX(0.08).rotateY(a).translate(x + Math.cos(a + 1.2) * 0.033, 0.0145, z + Math.sin(a + 1.2) * 0.033), '#d6dadc'); // kaşık
    cam.ekle(tas(torna(B.map(([r, h]) => [r, h + 0.0055]), k)), '#ffffff');
  }
  y.ekle(torna([[0, 0.002], [0.03, 0.002], [0.040, 0.022], [0.037, 0.022], [0.028, 0.008], [0, 0.008]], k), '#d9dcdd'); // şekerlik
  for (let i = 0; i < (mobil ? 5 : 9); i++) y.ekle(new THREE.BoxGeometry(0.0125, 0.0125, 0.0125).rotateY(i * 1.3).rotateX(i * 0.5).translate(Math.cos(i * 2.4) * 0.016 * (i % 3) * 0.6, 0.015 + (i % 3) * 0.004 + (i > 5 ? 0.008 : 0), Math.sin(i * 2.4) * 0.016 * (i % 3) * 0.6), '#fbfaf6');
  const g = new THREE.Group(); g.name = 'cay_tepsisi';
  const govde = new THREE.Mesh(y.bitir(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.4, metalness: 0, side: THREE.DoubleSide }));
  const tepsi = new THREE.Mesh(metal.bitir(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.75, side: THREE.DoubleSide })); tepsi.castShadow = !mobil;
  const bardak = new THREE.Mesh(cam.bitir(), new THREE.MeshStandardMaterial({ color: '#eaf4f6', transparent: true, opacity: 0.13, roughness: 0.05, metalness: 0, depthWrite: false })); bardak.renderOrder = 2;
  g.add(tepsi, govde, bardak); return g;
}

// Durak tabelası: beton ayaklı galvaniz direk, iki yüzlü yuvarlak köşeli mavi levha, göz hizasında sefer panosu. +z yüzü gelen araca bakar.
let _durak = null;
function durakAtlas() { // 1024×1024: sol 632×820 levha; sağ 380×560 sefer panosu; sağ alt köşe düz beyaz (direk)
  const c = document.createElement('canvas'); c.width = c.height = 1024; const g = c.getContext('2d'), Y = '"Barlow C", "Arial Narrow", system-ui, "Segoe UI", sans-serif'; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 1024, 1024); g.textAlign = 'center'; g.textBaseline = 'middle';
  const q = g.createLinearGradient(0, 0, 0, 820); q.addColorStop(0, '#1160b8'); q.addColorStop(1, '#0a4690'); g.fillStyle = q; g.fillRect(0, 0, 632, 820); g.strokeStyle = '#ffffff'; g.lineWidth = 14; g.beginPath(); g.roundRect(24, 24, 584, 772, 46); g.stroke();
  // yandan minibüs
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(96, 408); g.lineTo(96, 216); g.quadraticCurveTo(98, 176, 140, 174); g.lineTo(420, 174); g.quadraticCurveTo(456, 176, 480, 210); g.lineTo(518, 282); g.quadraticCurveTo(544, 292, 544, 326); g.lineTo(544, 408); g.closePath(); g.fill();
  g.fillStyle = '#0f59ab'; for (const x of [124, 214, 304]) { g.beginPath(); g.roundRect(x, 204, 74, 74, 8); g.fill(); } g.beginPath(); g.moveTo(396, 204); g.lineTo(430, 204); g.quadraticCurveTo(446, 206, 456, 224); g.lineTo(486, 278); g.lineTo(396, 278); g.closePath(); g.fill(); g.fillRect(386, 292, 5, 104);
  for (const x of [196, 446]) { g.fillStyle = '#0d4f9d'; g.beginPath(); g.arc(x, 412, 52, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x, 412, 38, 0, 7); g.fill(); g.fillStyle = '#0d4f9d'; g.beginPath(); g.arc(x, 412, 15, 0, 7); g.fill(); }
  g.fillStyle = '#ffffff'; g.font = `800 148px ${Y}`; g.fillText('DURAK', 316, 572); g.fillStyle = '#f2b52c'; g.beginPath(); g.roundRect(72, 664, 488, 84, 14); g.fill(); g.fillStyle = '#12283f'; g.font = `800 62px ${Y}`; g.fillText('KÖY MİNİBÜSÜ', 316, 709);
  // sefer panosu
  g.fillStyle = '#dfe4e6'; g.fillRect(644, 0, 380, 560); g.fillStyle = '#fbfaf5'; g.fillRect(660, 16, 348, 528); g.fillStyle = '#0d4f9d'; g.fillRect(660, 16, 348, 84); g.fillStyle = '#ffffff'; g.font = `800 50px ${Y}`; g.fillText('KÖY SEFERLERİ', 834, 60);
  g.fillStyle = '#22303c'; g.font = `700 36px ${Y}`; g.fillText('Minibüs dolunca kalkar', 834, 140); g.strokeStyle = 'rgba(20,40,60,0.35)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const y = 184 + i * 36; g.beginPath(); g.moveTo(680, y); g.lineTo(988, y); g.stroke(); g.fillStyle = 'rgba(30,48,66,0.55)'; g.fillRect(686, y + 14, 80 + (i * 53) % 90, 9); g.fillRect(906, y + 14, 60, 9); } g.fillStyle = '#7a1d16'; g.font = `700 30px ${Y}`; g.fillText('İyi yolculuklar', 834, 524);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function durakTabelasi({ mobil = false } = {}) {
  if (!_durak) {
    const y = yigin(), n = mobil ? 8 : 14, uv = (x0, y0, w, h) => (u, v) => [(x0 + u * w) / 1024, 1 - (y0 + (1 - v) * h) / 1024];
    y.ekle(new THREE.CylinderGeometry(0.17, 0.2, 0.5, n).translate(0, -0.19, 0), '#8f8c85').ekle(new THREE.CylinderGeometry(0.035, 0.035, 3.0, n).translate(0, 1.5, 0), '#a6adb1').ekle(new THREE.SphereGeometry(0.038, n, 5, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, 3.0, 0), '#4b5257');
    const levha = (en, boy, r, yo, z0, u) => { // yuvarlak köşeli, kalınlıklı levha; iki yüzde aynı baskı
      const s = new THREE.Shape(), a = en / 2, b = boy / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
      for (const on of [1, -1]) { const g = new THREE.ShapeGeometry(s, 5), p = g.attributes.position, t = g.attributes.uv; for (let i = 0; i < p.count; i++) t.setXY(i, p.getX(i) / en + 0.5, p.getY(i) / boy + 0.5); if (on < 0) g.rotateY(Math.PI); y.ekle(g.translate(0, yo, on * z0), '#ffffff', uv(...u)); }
      const N = s.getPoints(5), k = []; for (let i = 0; i < N.length - 1; i++) { const [p, q] = [N[i], N[i + 1]]; k.push(p.x, p.y, z0, p.x, p.y, -z0, q.x, q.y, z0, q.x, q.y, z0, p.x, p.y, -z0, q.x, q.y, -z0); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(k.length / 3 * 2), 2)); y.ekle(g.translate(0, yo, 0), '#9aa1a5'); // kenar
    };
    levha(0.66, 0.856, 0.055, 2.5, 0.046, [2, 2, 628, 816]); levha(0.40, 0.59, 0.02, 1.52, 0.046, [646, 2, 376, 556]);
    for (const h of [2.72, 2.28, 1.68, 1.36]) y.ekle(new THREE.BoxGeometry(0.10, 0.035, 0.084).translate(0, h, 0), '#6d7478'); // kelepçe
    const m = new THREE.MeshStandardMaterial({ map: durakAtlas(), vertexColors: true, roughness: 0.55, metalness: 0.1 }); _durak = { g: y.bitir(), m };
  }
  const o = new THREE.Mesh(_durak.g, _durak.m); o.name = 'durak_tabelasi'; o.castShadow = !mobil; return o;
}
