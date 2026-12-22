// Taşınan yük: çuval, süt güğümü, saman balyası. Biçimleri kodla çizilir; her ürün tek InstancedMesh (tek çizim), renk köşede.
// Biçimler birim küpün içindedir (−0,5…0,5); boyu yiginDiz verir. tasima.js kullanır; bakmak için araclar/esya-studyo.mjs.
import * as THREE from './lib/three.module.js';
import { PIKAP_KASA } from './arac-pikap.js';

export const URUNLER = [
  { ad: 'patates çuvalı', kisa: 'patates', renk: '#a3865a', boy: [0.5, 0.34, 0.78], kg: 50, adet: [10, 18], bicim: 'cuval' },
  { ad: 'buğday çuvalı', kisa: 'buğday', renk: '#d6c69a', boy: [0.5, 0.34, 0.78], kg: 50, adet: [10, 18], bicim: 'cuval' },
  { ad: 'süt güğümü', kisa: 'süt', renk: '#bfc4c9', boy: [0.36, 0.62, 0.36], kg: 40, adet: [8, 15], silindir: true, bicim: 'gugum' },
  { ad: 'saman balyası', kisa: 'saman', renk: '#c9b26a', boy: [0.5, 0.42, 0.85], kg: 25, adet: [10, 18], bicim: 'balya' },
];
const OTURMA = { cuval: 0.86, balya: 0.97, gugum: 1 }; // üstteki çuval alttakilerin arasına oturur

const rast = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const paket = (P, C, duz) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); if (duz) g.computeVertexNormals(); return g; };

// Dolu çuval: yastık gibi şişkin, iki ucu dikişle yassılmış, altı düz oturur; boyunda iki renkli şerit
function cuvalGeo(mobil) {
  const B = mobil ? 7 : 12, A = mobil ? 10 : 16, P = [], C = [], N = [], ix = [];
  for (let i = 0; i <= B; i++) {
    const t = i / B * 2 - 1, z = t * (1 - 0.05 * Math.abs(t)) * 0.525, s = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 3.4)), 0.5), h = 0.07 + 0.93 * s, w = 0.84 + 0.16 * s;
    for (let j = 0; j <= A; j++) {
      const a = j / A * Math.PI * 2, c = Math.cos(a), q = Math.sin(a), us = 0.72, jj = j % A, kir = (rast(i * 17 + jj * 3.7) - 0.5) * 0.045 * s;
      const x = Math.sign(c) * Math.pow(Math.abs(c), us) * 0.5 * w * (1 + kir), y = Math.sign(q) * Math.pow(Math.abs(q), us) * 0.54 * h * (1 + kir);
      P.push(x, Math.max(y, -0.5) - 0.0, z);
      const dikis = i === 0 || i === B ? 0.55 : i === 1 || i === B - 1 ? 0.86 : 1, serit = Math.abs(Math.abs(c) - 0.62) < 0.13 && q > 0, k = dikis * (0.80 + 0.2 * Math.max(0, q * 0.5 + 0.5)) * (0.94 + 0.12 * rast(i * 5.3 + jj * 11.1));
      C.push(...(serit ? [k * 0.62, k * 0.72, k * 0.95] : [k, k, k]));
    }
  }
  for (let i = 0; i < B; i++) for (let j = 0; j < A; j++) { const a = i * (A + 1) + j, b = a + A + 1; ix.push(a, a + 1, b, a + 1, b + 1, b); }
  for (const uc of [0, B]) { const o = P.length / 3, z = P[uc * (A + 1) * 3 + 2]; P.push(0, 0, z); C.push(0.5, 0.5, 0.5); for (let j = 0; j < A; j++) { const a = uc * (A + 1) + j; uc ? ix.push(o, a, a + 1) : ix.push(o, a + 1, a); } }
  const g = paket(P, C); g.setIndex(ix); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i <= B; i++) { const a = i * (A + 1), b = a + A, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } // dikişsiz gölge
  return g;
}
// Süt güğümü: geniş gövde, dar boyun, oturan kapak, omuzda iki kulp
function gugumGeo(mobil) {
  const A = mobil ? 10 : 18, K = [[0.44, -0.5, 0.6], [0.47, -0.47, 0.7], [0.47, -0.43, 0.95], [0.455, -0.42, 0.7], [0.455, 0.10, 1], [0.47, 0.115, 1.1], [0.455, 0.13, 0.85], [0.40, 0.21, 1], [0.27, 0.29, 0.95], [0.255, 0.36, 0.7], [0.33, 0.37, 0.6], [0.34, 0.41, 1.1], [0.33, 0.45, 1.05], [0.12, 0.465, 0.95], [0.10, 0.50, 1.05], [0, 0.50, 1.05]];
  const P = [], C = [], uc = (a, b, c) => { for (const [q, k] of [a, b, c]) { P.push(...q); C.push(k, k, k * 1.02); } };
  const nok = (i, j) => { const [r, y, k] = K[i], a = j / A * Math.PI * 2; return [[Math.cos(a) * r, y, Math.sin(a) * r], k * (0.92 + 0.08 * Math.cos(a * 3))]; };
  for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < A; j++) { const a = nok(i, j), b = nok(i, j + 1), c = nok(i + 1, j), d = nok(i + 1, j + 1); uc(a, c, b); if (K[i + 1][0] > 0) uc(b, c, d); }
  const kulp = new THREE.TorusGeometry(0.085, 0.022, mobil ? 4 : 6, mobil ? 6 : 10, Math.PI).toNonIndexed();
  for (const s of [1, -1]) { const k = kulp.clone().rotateZ(-Math.PI / 2 * s).translate(0.40 * s, 0.24, 0), p = k.attributes.position; for (let i = 0; i < p.count; i++) { P.push(p.getX(i), p.getY(i), p.getZ(i)); C.push(0.7, 0.7, 0.72); } }
  const e = paket(P, C, true), n = e.attributes.normal, p = e.attributes.position, top = new Map(), an = (i) => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`; // yan yana yüzlerin normali ortalanır (yalnız çevre boyunca yumuşak)
  for (let i = 0; i < p.count; i++) { const k = an(i) + (Math.abs(n.getY(i)) > 0.8 ? 'u' : 'y'), v = top.get(k) ?? new THREE.Vector3(); v.x += n.getX(i); v.y += n.getY(i); v.z += n.getZ(i); top.set(k, v); }
  for (let i = 0; i < p.count; i++) { const v = top.get(an(i) + (Math.abs(n.getY(i)) > 0.8 ? 'u' : 'y')), L = v.length() || 1; n.setXYZ(i, v.x / L, v.y / L, v.z / L); }
  return e;
}
// Saman balyası: kenarları dağınık sıkışmış saman, iki sıra ip
function balyaGeo(mobil) {
  const P = [], C = [], n = mobil ? [2, 2, 4] : [4, 3, 8], tit = (x, y, z) => { const k = Math.round(x * 97) * 13.7 + Math.round(y * 89) * 5.1 + Math.round(z * 83) * 2.3; return [(rast(k) - 0.5) * 0.05, (rast(k + 7) - 0.5) * 0.05, (rast(k + 19) - 0.5) * 0.028]; };
  for (let e = 0; e < 3; e++) for (const s of [1, -1]) { const u = (e + 1) % 3, v = (e + 2) % 3; for (let i = 0; i < n[u]; i++) for (let j = 0; j < n[v]; j++) {
    const nok = (a, b) => { const q = [0, 0, 0]; q[e] = 0.475 * s; q[u] = (a / n[u] - 0.5) * 0.95; q[v] = (b / n[v] - 0.5) * 0.95; const t = tit(...q); return [q[0] + t[0], q[1] + t[1], q[2] + t[2]]; };
    const a = nok(i, j), b = nok(i + 1, j), c = nok(i + 1, j + 1), d = nok(i, j + 1);
    for (const U of s > 0 ? [[a, b, c], [a, c, d]] : [[a, c, b], [a, d, c]]) { const k = 0.72 + 0.36 * rast(P.length * 0.77) + (e === 1 && s > 0 ? 0.06 : 0); for (const q of U) { P.push(...q); C.push(k, k * 0.98, k * 0.9); } }
  } }
  const g = paket(P, C, true), T = [];
  for (const z of [-0.2, 0.2]) for (const [w, h, x, y] of [[1.0, 0.02, 0, 0.495], [1.0, 0.02, 0, -0.49], [0.02, 0.99, 0.49, 0], [0.02, 0.99, -0.49, 0]]) T.push(new THREE.BoxGeometry(w, h, 0.016).toNonIndexed().translate(x, y, z)); // ip
  const pp = [...g.attributes.position.array], nn = [...g.attributes.normal.array], cc = [...C]; for (const t of T) { pp.push(...t.attributes.position.array); nn.push(...t.attributes.normal.array); for (let i = 0; i < t.attributes.position.count; i++) cc.push(0.24, 0.34, 0.62); }
  const s = paket(pp, cc); s.setAttribute('normal', new THREE.Float32BufferAttribute(nn, 3)); return s;
}

const KUR = { cuval: cuvalGeo, gugum: gugumGeo, balya: balyaGeo };
export function yukKur({ mobil = false } = {}) {
  const geo = {}, mat = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true }), _o = new THREE.Object3D();
  function yigin(urun, say) {
    const m = new THREE.InstancedMesh(geo[urun.bicim] ??= KUR[urun.bicim](mobil), mat, say);
    m.name = 'yuk_' + urun.bicim; m.castShadow = !mobil; m.receiveShadow = true; m.frustumCulled = false;
    const c = new THREE.Color(urun.renk);
    for (let i = 0; i < say; i++) m.setColorAt(i, c.clone().multiplyScalar(0.88 + ((i * 37) % 10) / 40));
    return m;
  }
  function yiginDiz(m, urun, say, yer) { // yer(i) → [x, y, z, donus]: i. parçanın yeri
    const [bx, by, bz] = urun.boy;
    for (let i = 0; i < m.count; i++) {
      if (i >= say) { _o.scale.set(0, 0, 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); continue; }
      const [x, y, z, r] = yer(i); _o.position.set(x, y + by / 2, z); _o.rotation.set(0, r, 0); _o.scale.set(bx, by, bz); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  const katBoyu = (urun) => urun.boy[1] * OTURMA[urun.bicim] + 0.01;
  const egri = (i, urun) => (urun.silindir ? (rast(i) - 0.5) * 0.7 : (rast(i * 3.1) - 0.5) * 0.10); // elle istiflenmiş gibi hafif çarpık
  const kasaYeri = (urun) => (i) => { // kamyonet kasası (araclar-modeller.js: kasa x ±0,94, taban y 0,82, z −2,42…0,16; önde sabit sandık)
    const kat = Math.floor(i / 6), j = i % 6, sut = j % 3, sira = Math.floor(j / 3);
    return [-0.56 + sut * 0.56, 0.88 + kat * katBoyu(urun), -1.95 + sira * 0.86, egri(i, urun)];
  };
  // pikabın kasası kısa (1,47 m) ve tabanda davlumbazlar var: ilk kat davlumbazların arasına, üst katlar küpeşteden küpeşteye.
  // Çuval ve balya kasaya sığacak kadar basılır (boy 0,72 m)
  function kasayaDiz(m, urun, say, tur) {
    if (tur !== 'pikap') { yiginDiz(m, urun, say, kasaYeri(urun)); return; }
    const K = PIKAP_KASA, orta = (K.z0 + K.z1) / 2, sil = !!urun.silindir, u = sil ? urun : { ...urun, boy: [urun.boy[0], urun.boy[1] * 0.92, 0.72] }, bx = u.boy[0], by = katBoyu(u);
    const sutun0 = Math.floor((2 * K.xDar) / bx), sutun1 = Math.floor((2 * K.x) / bx), sira = sil ? 4 : 2, adim = sil ? bx : 0.73, ilk = sutun0 * sira;
    yiginDiz(m, u, say, (i) => { const alt = i < ilk, j = alt ? i : i - ilk, n = alt ? sutun0 : sutun1, kat = alt ? 0 : 1 + Math.floor(j / (n * sira)), q = alt ? j : j % (n * sira); return [((q % n) - (n - 1) / 2) * (bx + 0.01), K.y + 0.012 + kat * by, orta + ((sira - 1) / 2 - Math.floor(q / n)) * adim, egri(i, u) * 0.6]; });
  }
  return { yigin, yiginDiz, kasayaDiz, katBoyu };
}
