// Şantiye çevresi (videodaki gibi): top top yapraklı iri ağaçlar (bir kısmı teras tepesinde), bağ sıraları ve
// alt yüzü düz, köşeli beyaz bulutlar. Hepsi örneklenmiş ağ (InstancedMesh): az çizim çağrısı; telefonda sayılar az.
// santiyeCevreKur(zeminY, merkez, THREE, { kazi }) → { grup, guncelle(dt) }
//   zeminY: kazı alanı içinde kazi.y, dışında arazi yüksekliği. kazi verilirse (terasKur'dan sonra) teras tepesine de ağaç.
//   guncelle: bulutlar yavaşça süzülür; teras tepesindeki ağacın altı kazılırsa ağaç yeni zemine iner.
import * as THREE_ from './lib/three.module.js';
import { PROFIL } from './stiller/ortak.js';
import { ocakNoktasi, rampaUzak } from './santiye-ocak.js';

// yaprak/bağ malzemesi: yüzey küçük toplardan oluşmuş gibi (gölgelendiricide hücre deseni + kabartma; doku dosyası yok)
function topcukMalzeme(THREE, renk, { frek = 7, mobil = false } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: renk, roughness: 0.88, metalness: 0, flatShading: mobil });
  if (mobil) return m;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTcP;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vTcP = (instanceMatrix * vec4(position, 1.0)).xyz;
        #else
          vTcP = position;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vTcP;
        vec3 tcH3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
        float tcTop(vec3 p) { vec3 i = floor(p), f = fract(p); float en = 8.0;
          for (int z = -1; z <= 1; z++) for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
            vec3 g = vec3(float(x), float(y), float(z)), o = g + 0.15 + tcH3(i + g) * 0.7 - f; en = min(en, dot(o, o)); }
          return en; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float tcYakin = 1.0 - smoothstep(0.03, 0.12, length(fwidth(vTcP)));
        float tcK = 1.0 - smoothstep(0.0, 0.42, tcTop(vTcP * ${frek.toFixed(1)}));
        diffuseColor.rgb *= mix(1.0, 0.62 + 0.45 * tcK, tcYakin);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 tcPos = -vViewPosition, dpx = dFdx(tcPos), dpy = dFdy(tcPos); float hx = dFdx(tcK), hy = dFdy(tcK);
          vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1);
          vec3 grad = sign(det) * (hx * r1 + hy * r2);
          normal = normalize(mix(normal, normalize(abs(det) * normal - grad * 0.9), tcYakin)); }`);
  };
  m.customProgramCacheKey = () => 'topcuk' + frek;
  return m;
}

// geometrileri tek geometride topla (konum + normal, indeksiz)
function birlestir(THREE, liste) {
  const P = [], N = [];
  for (const g0 of liste) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  return g;
}

export function santiyeCevreKur(zeminY, merkez, THREE = THREE_, { kazi = null } = {}) {
  const mobil = !!PROFIL.mobil;
  const mx = merkez.x, mz = merkez.z, y0 = zeminY(mx, mz);
  const grup = new THREE.Group();
  grup.name = 'santiye_cevre';
  grup.position.set(mx, y0, mz); // alt nesneler merkeze göre (gölgelendiricide küçük sayılar)
  let tohum = 1212;
  const rnd = () => { tohum = (Math.imul(tohum, 1664525) + 1013904223) >>> 0; return tohum / 4294967296; };
  const yer = (dx, dz) => zeminY(mx + dx, mz + dz) - y0;
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), c = new THREE.Color();
  const kazKutu = kazi ? [kazi.x0 - mx - 3, kazi.z0 - mz - 3, kazi.x1 - mx + 3, kazi.z1 - mz + 3] : [-93, -93, 93, 93];
  const kutuIci = (dx, dz) => dx > kazKutu[0] && dx < kazKutu[2] && dz > kazKutu[1] && dz < kazKutu[3];

  // ---------------- Bağ: açık tarafın (+x) dışında; sıralar dışa doğru (x boyunca), içeriden bakınca aralar görünür
  const BAG = { x0: kazKutu[2] + 6, x1: kazKutu[2] + (mobil ? 36 : 54), z0: -20, z1: mobil ? 22 : 46, sira: 3.3, ara: mobil ? 1.5 : 1.15 };
  const bagIci = (dx, dz) => dx > BAG.x0 - 4 && dx < BAG.x1 + 4 && dz > BAG.z0 - 4 && dz < BAG.z1 + 4;
  {
    const yerler = [];
    for (let z = BAG.z0; z <= BAG.z1; z += BAG.sira) for (let x = BAG.x0; x <= BAG.x1; x += BAG.ara) yerler.push([x + (rnd() - 0.5) * 0.15, z + (rnd() - 0.5) * 0.12]);
    const caliG = new THREE.IcosahedronGeometry(1, mobil ? 0 : 1);
    const cali = new THREE.InstancedMesh(caliG, topcukMalzeme(THREE, '#ffffff', { frek: 9, mobil }), yerler.length);
    const govdeG = new THREE.CylinderGeometry(0.045, 0.07, 1, 5); govdeG.translate(0, 0.5, 0);
    const govde = new THREE.InstancedMesh(govdeG, new THREE.MeshStandardMaterial({ color: '#4a3524', roughness: 0.95 }), yerler.length);
    if (mobil) govde.count = 0; // telefonda asma gövdeleri çizilmez (uzaktan görünmez, ~5 bin üçgen)
    yerler.forEach(([x, z], i) => {
      const y = yer(x, z), boy = 0.55 + rnd() * 0.12;
      govde.setMatrixAt(i, _m.compose(_p.set(x, y - 0.05, z), _q.identity(), _s.set(1, boy, 1)));
      _q.setFromEuler(_e.set(0, rnd() * 0.3 - 0.15, 0));
      // sıra boyunca bitişik yuvarlak çalılar (yeşil çit gibi)
      cali.setMatrixAt(i, _m.compose(_p.set(x, y + boy + 0.24, z), _q, _s.set(0.66 + rnd() * 0.12, 0.4 + rnd() * 0.1, 0.36 + rnd() * 0.06)));
      cali.setColorAt(i, c.set('#58a632').offsetHSL((rnd() - 0.5) * 0.04, 0, (rnd() - 0.5) * 0.08));
    });
    // sıra başı ve sonunda kazık
    const kaziklar = [];
    for (let z = BAG.z0; z <= BAG.z1; z += BAG.sira) for (const x of [BAG.x0 - 0.9, BAG.x1 + 0.9]) kaziklar.push([x, z]);
    const kazikG = new THREE.CylinderGeometry(0.06, 0.07, 1.5, 5); kazikG.translate(0, 0.7, 0);
    const kazik = new THREE.InstancedMesh(kazikG, new THREE.MeshStandardMaterial({ color: '#7a6040', roughness: 0.9 }), kaziklar.length);
    kaziklar.forEach(([x, z], i) => kazik.setMatrixAt(i, _m.compose(_p.set(x, yer(x, z), z), _q.identity(), _s.set(1, 1, 1))));
    for (const im of [cali, govde, kazik]) Object.assign(im, { castShadow: !mobil && im === cali, receiveShadow: true, frustumCulled: false });
    cali.name = 'santiye_bag';
    grup.add(cali, govde, kazik);
  }

  // ---------------- Ağaçlar: kalın gövde + çatal dallar, iri top top taç
  const agacYer = [];
  const ADET = mobil ? 9 : 22;
  for (let d = 0; agacYer.length < ADET && d < 600; d++) {
    const a = rnd() * Math.PI * 2, r = 98 + rnd() * 70, dx = Math.cos(a) * r, dz = Math.sin(a) * r;
    if (kutuIci(dx, dz) || bagIci(dx, dz) || agacYer.some((t) => Math.hypot(t.x - dx, t.z - dz) < 9)) continue;
    agacYer.push({ x: dx, z: dz, b: 1.1 + rnd() * 0.55, teras: false });
  }
  if (kazi?.teras) { // teras tepesinde (videodaki gibi duvarın üstünde) birkaç ağaç
    const T = kazi.teras;
    for (let d = 0, n = 0; n < (mobil ? 3 : 6) && d < 200; d++) {
      const nk = ocakNoktasi(T.cx, T.cz, rnd() * Math.PI * 2, T.SIRT_BAS + 1.4);
      const dx = nk.x - mx, dz = nk.z - mz;
      if (nk.maske < 0.97 || rampaUzak(T, nk.x, nk.z) < 6 || agacYer.some((t) => Math.hypot(t.x - dx, t.z - dz) < 14)) continue;
      agacYer.push({ x: dx, z: dz, b: 1.05 + rnd() * 0.35, teras: true }); n++;
    }
  }
  const govdeParca = [];
  { // gövde + iki dal (birim boy; örnek ölçeği ağacı büyütür)
    const g1 = new THREE.CylinderGeometry(0.2, 0.32, 3.4, 7); g1.translate(0, 1.7, 0);
    const g2 = new THREE.CylinderGeometry(0.1, 0.15, 2.0, 6); g2.translate(0, 1.0, 0); g2.rotateZ(0.62); g2.translate(0.05, 2.6, 0);
    const g3 = new THREE.CylinderGeometry(0.09, 0.14, 1.8, 6); g3.translate(0, 0.9, 0); g3.rotateZ(-0.55); g3.rotateY(1.9); g3.translate(-0.04, 2.9, 0);
    govdeParca.push(g1, g2, g3);
  }
  const TAC_PARCA = mobil ? 4 : 7;
  const govdeIM = new THREE.InstancedMesh(birlestir(THREE, govdeParca), new THREE.MeshStandardMaterial({ color: '#5e4128', roughness: 0.92 }), agacYer.length);
  const tacG = new THREE.IcosahedronGeometry(1, mobil ? 1 : 2);
  { // taç parçası hafif yamuk (kusursuz küre değil)
    const p = tacG.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.07 * Math.sin(x * 4.1 + y * 2.3) + 0.05 * Math.sin(z * 5.3 - x * 1.7); p.setXYZ(i, x * k, y * k * 0.92, z * k); }
    tacG.computeVertexNormals();
  }
  const tacIM = new THREE.InstancedMesh(tacG, topcukMalzeme(THREE, '#ffffff', { frek: 6.5, mobil }), agacYer.length * TAC_PARCA);
  const agacRenk = ['#3f8d2b', '#4a9a30', '#37802a', '#55a338'];
  agacYer.forEach((t, i) => {
    t.y = yer(t.x, t.z);
    const yon = rnd() * Math.PI * 2;
    govdeIM.setMatrixAt(i, _m.compose(_p.set(t.x, t.y - 0.1, t.z), _q.setFromEuler(_e.set(0, yon, 0)), _s.setScalar(t.b)));
    const tepe = 4.6 * t.b, temel = agacRenk[i % agacRenk.length];
    for (let k = 0; k < TAC_PARCA; k++) {
      const a = (k / TAC_PARCA) * Math.PI * 2 + rnd() * 0.6, r = k === 0 ? 0 : (1.1 + rnd() * 0.7) * t.b, yuk = k === 0 ? 0.5 * t.b : (rnd() - 0.35) * 1.4 * t.b;
      const boy = (k === 0 ? 2.1 : 1.3 + rnd() * 0.6) * t.b;
      tacIM.setMatrixAt(i * TAC_PARCA + k, _m.compose(_p.set(t.x + Math.cos(a) * r, t.y + tepe + yuk, t.z + Math.sin(a) * r), _q.setFromEuler(_e.set(rnd(), rnd() * 6, rnd())), _s.set(boy, boy * (0.85 + rnd() * 0.2), boy)));
      tacIM.setColorAt(i * TAC_PARCA + k, c.set(temel).offsetHSL(0, 0, (rnd() - 0.5) * 0.07));
    }
  });
  for (const im of [govdeIM, tacIM]) Object.assign(im, { castShadow: !mobil, receiveShadow: true, frustumCulled: false });
  govdeIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tacIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  tacIM.name = 'santiye_agac';
  grup.add(govdeIM, tacIM);

  // ---------------- Bulutlar: köşeli, alt yüzü düz, beyaz (sisten etkilenmez)
  const bulutGrup = new THREE.Group();
  bulutGrup.name = 'santiye_bulut';
  const bulutM = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#c9d4e4', emissiveIntensity: 0.45, roughness: 1, flatShading: true, fog: false });
  for (let b = 0; b < (mobil ? 3 : 8); b++) {
    const parca = [], R = 15 + rnd() * 10, n = 5 + Math.floor(rnd() * 4);
    for (let k = 0; k < n; k++) {
      const g = new THREE.IcosahedronGeometry(R * (0.55 + rnd() * 0.5), 1);
      g.translate((k / (n - 1) - 0.5) * R * 3.2 + (rnd() - 0.5) * R * 0.5, rnd() * R * 0.35, (rnd() - 0.5) * R * 0.9);
      parca.push(g);
    }
    const g = birlestir(THREE, parca), p = g.attributes.position, alt = -R * 0.18;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < alt) p.setY(i, alt); // düz taban
    g.computeVertexNormals();
    const bulut = new THREE.Mesh(g, bulutM);
    const a = (b / (mobil ? 3 : 8)) * Math.PI * 2 + rnd() * 0.5, r = 190 + rnd() * 230; // her yönde biri
    bulut.position.set(Math.cos(a) * r, 85 + rnd() * 50, Math.sin(a) * r);
    bulut.rotation.y = rnd() * Math.PI;
    bulut.scale.set(1, 0.8 + rnd() * 0.3, 1);
    bulutGrup.add(bulut);
  }
  grup.add(bulutGrup);

  // teras tepesindeki ağaçların altı kazılırsa yeni zemine insin (karede bir ağaç denetlenir)
  const terasAgac = agacYer.map((t, i) => [t, i]).filter(([t]) => t.teras);
  let sira = 0;
  function guncelle(dt) {
    bulutGrup.rotation.y += dt * 0.004;
    if (!terasAgac.length) return;
    const [t, i] = terasAgac[sira++ % terasAgac.length];
    const yeni = yer(t.x, t.z), fark = yeni - t.y;
    if (Math.abs(fark) < 0.25) return;
    t.y = yeni;
    govdeIM.getMatrixAt(i, _m); _m.elements[13] += fark; govdeIM.setMatrixAt(i, _m); govdeIM.instanceMatrix.needsUpdate = true;
    for (let k = 0; k < TAC_PARCA; k++) { tacIM.getMatrixAt(i * TAC_PARCA + k, _m); _m.elements[13] += fark; tacIM.setMatrixAt(i * TAC_PARCA + k, _m); }
    tacIM.instanceMatrix.needsUpdate = true;
  }

  return { grup, guncelle };
}
