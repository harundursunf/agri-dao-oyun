// Fotoğraf dal kartlı çam (CC0 köknar dalı: ornek/varlik/doku/dal_ladin_1..3.png, Poly Haven fir_tree_01).
//  · Yakın: gövde + basamak basamak dallar; her dal V biçiminde iki çapraz kart (yandan da dolu görünür). Normaller taç
//    merkezinden dışarı (yumuşak hacim ışığı); dal dibi koyu, ucu açık (iç gölge). Dal görüntüleri tek atlasta (sapı altta).
//  · Uzak: yakın ağaç bir kez dokuya çizilir (yandan, ortografik), iki çapraz dik kartla gösterilir: yakınla aynı görünüm.
// Malzemeler av-saha.js'te kurulur (rüzgâr, kar, gök ışığı zinciri); burada yalnız geometri ve dokular.
import * as THREE from './lib/three.module.js';
import { rastgele, CAM_BOY } from './av-agac.js';
import { doku } from './varlik.js';

// üç dal görüntüsü yan yana (her biri 512×512 hücrede, sapı alt kenarın ortasında) → { tex, n } ya da null
export async function dalAtlasi() {
  const l = (await Promise.all([1, 2, 3].map((i) => doku(`dal_ladin_${i}.png`, { tekrar: false })))).filter(Boolean);
  if (!l.length) return null;
  const W = 512, cv = document.createElement('canvas'); cv.width = W * l.length; cv.height = W;
  const g = cv.getContext('2d');
  l.forEach((t, i) => { const im = t.image, s = Math.min(W / im.width, W / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, i * W + (W - w) / 2, W - h, w, h); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, n: l.length };
}

// dal kartları (gövdesiz): position, normal, uv, color (iç gölge); n: atlastaki dal sayısı
export function camKartGeometrisi(n = 3, ayrinti = 1) {
  const H = CAM_BOY, r = rastgele(707), P = [], N = [], U = [], C = [], I = [];
  const merkezY = H * 0.55, _p = new THREE.Vector3(), _d = new THREE.Vector3(), _s = new THREE.Vector3(), _u = new THREE.Vector3(), _y = new THREE.Vector3();
  const nokta = (p, u, v, ton) => {
    P.push(p.x, p.y, p.z); U.push(u, v);
    _p.set(p.x, (p.y - merkezY) * 0.45, p.z); if (_p.lengthSq() < 1e-6) _p.set(0, 1, 0); _p.normalize(); _p.y += 0.35; _p.normalize();
    N.push(_p.x, _p.y, _p.z); C.push(ton, ton, ton);
    return P.length / 3 - 1;
  };
  // kart: taban (sap), uç, yan (birim, kart düzleminde dala dik), genişlik, atlas hücresi, ton (taban, uç)
  const kart = (taban, uc, yan, w, hucre, t0, t1) => {
    const u0 = hucre / n + 0.002, u1 = (hucre + 1) / n - 0.002;
    const a = nokta(_p.copy(taban).addScaledVector(yan, -w * 0.5), u0, 0, t0), b = nokta(_p.copy(taban).addScaledVector(yan, w * 0.5), u1, 0, t0);
    const c = nokta(_p.copy(uc).addScaledVector(yan, w * 0.5), u1, 1, t1), d = nokta(_p.copy(uc).addScaledVector(yan, -w * 0.5), u0, 1, t1);
    I.push(a, b, c, a, c, d);
  };
  const T = ayrinti > 0.7 ? 13 : 9, B0 = ayrinti > 0.7 ? 8 : 6;
  for (let k = 0; k < T; k++) {
    const t = k / (T - 1), y = H * (0.2 + 0.72 * t);
    const L = (H * 0.25 * Math.pow(1 - t, 0.9) + H * 0.04) * (0.88 + 0.24 * r());
    const nB = Math.max(3, Math.round(B0 * (1 - t * 0.35))), a0 = k * 2.39996;
    const ton0 = 0.42 + 0.3 * t, ton1 = 0.85 + 0.15 * t; // alt dallar ve dal dipleri gölgede
    for (let j = 0; j < nB; j++) {
      const a = a0 + (j / nB) * Math.PI * 2 + (r() - 0.5) * 0.45, sark = 0.28 + 0.32 * (1 - t) + (r() - 0.5) * 0.12;
      _d.set(Math.cos(a), -sark, Math.sin(a)).normalize();
      const taban = new THREE.Vector3(Math.cos(a) * 0.15, y + (r() - 0.5) * H * 0.02, Math.sin(a) * 0.15);
      const uc = taban.clone().addScaledVector(_d, L);
      _s.set(-Math.sin(a), 0, Math.cos(a));                 // yatay, dala dik
      _y.crossVectors(_d, _s).normalize();                   // dala dik, yukarı yakın
      const w = L * (0.95 + 0.25 * r()), h = Math.floor(r() * n);
      for (const ru of [0.5, -0.5]) { _u.copy(_s).multiplyScalar(Math.cos(ru)).addScaledVector(_y, Math.sin(ru)); kart(taban, uc, _u.clone(), w, (h + (ru > 0 ? 0 : 1)) % n, ton0, ton1); }
    }
  }
  // tepe: iki çapraz dik kart (dal ucu yukarı)
  const tb = new THREE.Vector3(0, H * 0.86, 0), tu = new THREE.Vector3(0, H * 1.07, 0);
  kart(tb, tu, new THREE.Vector3(1, 0, 0), H * 0.13, 0, 0.7, 1); kart(tb, tu, new THREE.Vector3(0, 0, 1), H * 0.13, 1 % n, 0.7, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeBoundingSphere();
  return g;
}

// uzak: iki çapraz dik kart (yarıçap R, boy H), uv tüm dokuyu kaplar; normaller yarıküre (taç gibi aydınlanır).
// yatik: normaller yataya yakın (yüzey normaline bakan kar örtüsü tutmaz): kar, ağacın karlı dokusundan gelir (çam; yoksa
// dokudaki dal karının üstüne bir kat daha biner, uzaktaki ağaç bembeyaz kesilir)
export function camUzakKartGeometrisi(R = CAM_BOY * 0.32, H = CAM_BOY * 1.08, yatik = false) {
  const P = [], N = [], U = [], C = [], I = [];
  for (const [ax, az] of [[1, 0], [0, 1]]) {
    const b = P.length / 3;
    for (const [s, y, u, v] of [[-1, 0, 0, 0], [1, 0, 1, 0], [1, H, 1, 1], [-1, H, 0, 1]]) {
      P.push(ax * R * s, y, az * R * s); U.push(u, v); C.push(1, 1, 1);
      const n = new THREE.Vector3(ax * s, yatik ? 0.22 + (y / H) * 0.12 : 0.5 + (y / H) * 0.5, az * s).normalize(); N.push(n.x, n.y, n.z);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeBoundingSphere();
  return g;
}

// yapraklı ağaç: eski taç (çekirdek, daraltılmış) + taç yüzeyine dışa bakan yaprak demeti kartları, tek geometride iki grup
// (grup 0: çekirdek, köşe renkli; grup 1: kartlar, dokulu). tac: indekssiz taç geometrisi (position, normal, color)
export function yaprakKartGeometrisi(tac, { n = 90, boy = 1.1, dar = 0.76, tohum = 515 } = {}) {
  const r = rastgele(tohum), p = tac.attributes.position, nr = tac.attributes.normal, col = tac.attributes.color, adet = p.count / 3;
  const mrk = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { mrk.x += p.getX(i); mrk.y += p.getY(i); mrk.z += p.getZ(i); } mrk.divideScalar(p.count);
  const top = [0], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  for (let t = 0; t < adet; t++) { a.fromBufferAttribute(p, t * 3); b.fromBufferAttribute(p, t * 3 + 1); c.fromBufferAttribute(p, t * 3 + 2); top.push(top[t] + e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() / 2); }
  const P = [], N = [], U = [], C = [];
  for (let i = 0; i < p.count; i++) { // çekirdek: daraltılmış, biraz koyu taç (uv 0)
    P.push(mrk.x + (p.getX(i) - mrk.x) * dar, mrk.y + (p.getY(i) - mrk.y) * dar, mrk.z + (p.getZ(i) - mrk.z) * dar);
    N.push(nr.getX(i), nr.getY(i), nr.getZ(i)); U.push(0, 0); C.push(col.getX(i) * 0.5, col.getY(i) * 0.5, col.getZ(i) * 0.5); // gölgeli iç
  }
  const cekirdek = p.count, ust = new THREE.Vector3(), yan = new THREE.Vector3(), nn = new THREE.Vector3(), m = new THREE.Vector3(), q = new THREE.Vector3(), ek = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    const x = r() * top[adet]; let t = 0; while (t < adet - 1 && top[t + 1] < x) t++; // alana göre üçgen
    a.fromBufferAttribute(p, t * 3); b.fromBufferAttribute(p, t * 3 + 1); c.fromBufferAttribute(p, t * 3 + 2);
    let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    m.copy(a).addScaledVector(e1.subVectors(b, a), u).addScaledVector(e2.subVectors(c, a), v);
    nn.copy(m).sub(mrk); nn.y *= 0.7; nn.normalize();
    nn.x += (r() - 0.5) * 0.7; nn.y += (r() - 0.3) * 0.6; nn.z += (r() - 0.5) * 0.7; nn.normalize();
    m.addScaledVector(nn, 0.15);
    ust.set(0, 1, 0).addScaledVector(nn, -nn.y); if (ust.lengthSq() < 0.01) ust.set(1, 0, 0); ust.normalize();
    yan.crossVectors(nn, ust).normalize();
    const don = r() * Math.PI * 2; q.copy(ust).multiplyScalar(Math.cos(don)).addScaledVector(yan, Math.sin(don)); yan.crossVectors(nn, q).normalize(); // kart içi dönüş
    const s = boy * (0.75 + 0.5 * r()) * 0.5, ton = 0.62 + 0.38 * Math.max(0, nn.y * 0.5 + 0.5);
    const kose = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].map(([sx, sy, uu, vv]) => { ek.copy(m).addScaledVector(yan, sx * s).addScaledVector(q, sy * s); return [ek.x, ek.y, ek.z, uu, vv]; });
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [px, py, pz, uu, vv] = kose[i]; P.push(px, py, pz); U.push(uu, vv); C.push(ton, ton, ton);
      a.set(px - mrk.x, (py - mrk.y) * 0.7, pz - mrk.z).normalize(); a.y += 0.25; a.normalize(); N.push(a.x, a.y, a.z); // taç gibi yumuşak ışık
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.addGroup(0, cekirdek, 0); g.addGroup(cekirdek, P.length / 3 - cekirdek, 1); g.computeBoundingSphere();
  return g;
}

// çalı atlası: verilen kartlar yan yana (her biri 512×512 hücrede, kökü alt kenarın ortasında) → { tex, n } ya da null
export async function kartAtlasi(adlar) {
  const l = await Promise.all(adlar.map((a) => doku(`${a}.png`, { tekrar: false })));
  if (l.some((t) => !t)) return null;
  const W = 512, cv = document.createElement('canvas'); cv.width = W * l.length; cv.height = W;
  const g = cv.getContext('2d');
  l.forEach((t, i) => { const im = t.image, s = Math.min(W / im.width, W / im.height), w = im.width * s, h = im.height * s; g.drawImage(im, i * W + (W - w) / 2, W - h, w, h); });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return { tex, n: l.length };
}
// çalı: üç çapraz dik kart (60° arayla), en W, boy H; normaller çalının ortasından dışarı (yumuşak hacim)
export function caliKartGeometrisi(W = 1.8, H = 1.5) {
  const P = [], N = [], U = [], I = [], v = new THREE.Vector3();
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI, cx = Math.cos(a) * W / 2, cz = Math.sin(a) * W / 2, b = P.length / 3;
    for (const [s, y, u, vv] of [[-1, -0.05, 0, 0], [1, -0.05, 1, 0], [1, H, 1, 1], [-1, H, 0, 1]]) {
      P.push(cx * s, y, cz * s); U.push(u, vv);
      v.set(cx * s, (y - H * 0.35) * 0.8, cz * s).normalize(); v.y += 0.45; v.normalize(); N.push(v.x, v.y, v.z);
    }
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeBoundingSphere();
  return g;
}

// gövdeye silindirik uv (kabuk dokusu için): çevrede tur sayısı, boyda m başına; üçgen başına dikiş düzeltmesi
export function silindirUV(geo, tur = 2, boy = 1.7) {
  const p = geo.attributes.position, n = p.count, uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { uv[i * 2] = (Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI * 2) + 0.5) * tur; uv[i * 2 + 1] = p.getY(i) / boy; }
  if (!geo.index) for (let i = 0; i < n; i += 3) { // indekssiz: dikişten geçen üçgende küçük u'ları bir tur öteye al
    const a = uv[i * 2], b = uv[i * 2 + 2], c = uv[i * 2 + 4], mx = Math.max(a, b, c);
    for (let k = 0; k < 3; k++) if (mx - uv[(i + k) * 2] > tur * 0.5) uv[(i + k) * 2] += tur;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// yakın ağacı (gövde + kartlar) yandan dokuya çiz: düz ortam ışığıyla (renk, gölgesiz) → uzak kart dokusu
export function uzakDokuCiz(renderer, parcalar, { R = CAM_BOY * 0.32, H = CAM_BOY * 1.08, en = 256, boy = 512 } = {}) {
  const hedef = new THREE.WebGLRenderTarget(en, boy, { samples: 4, colorSpace: THREE.SRGBColorSpace });
  hedef.texture.colorSpace = THREE.SRGBColorSpace;
  const sahne = new THREE.Scene(), kam = new THREE.OrthographicCamera(-R, R, H, 0, -50, 50);
  kam.position.set(0, 0, 20); kam.lookAt(0, 0, 0);
  sahne.add(new THREE.AmbientLight('#ffffff', 2.2));
  const g = new THREE.DirectionalLight('#ffffff', 0.9); g.position.set(0.3, 1, 1); sahne.add(g);
  const m4 = new THREE.Matrix4();
  for (const [geo, mat] of parcalar) { const im = new THREE.InstancedMesh(geo, mat, 1); im.setMatrixAt(0, m4); im.frustumCulled = false; sahne.add(im); }
  const eskiHedef = renderer.getRenderTarget(), eskiRenk = new THREE.Color(), eskiA = renderer.getClearAlpha();
  renderer.getClearColor(eskiRenk);
  renderer.setRenderTarget(hedef); renderer.setClearColor('#2a3a26', 0); renderer.clear(); renderer.render(sahne, kam);
  renderer.setRenderTarget(eskiHedef); renderer.setClearColor(eskiRenk, eskiA);
  return hedef.texture;
}
