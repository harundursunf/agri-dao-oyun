// Elektrik direkleri ve sarkık teller: kasaba sokaklarında yolun bir yanında ~35 m arayla beton direk + travers,
// aralarında üç tel (zincir eğrisi gibi sarkık). Direkler InstancedMesh, teller tek LineSegments: 2 çizim çağrısı.
import { DOGU, ILCE_MERKEZ } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { DIREK_BOY, elektrikDirekCiz, esyaGeo, yakinGiydir } from './sokak-esya.js';
import { AYAR } from './sahne.js';
import { inceEngelEkle } from './ince-engel.js';

const H = (x, z, t) => { let h = Math.imul((Math.floor(x * 1.7) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 2.3) | 0) + t * 911, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };

const TASIT = (q) => q.sinif !== 'yaya';
export function elektrikKur(yollar, zemin, malzeme, { merkez = ILCE_MERKEZ, yaricap = 1700, dizin = null, yd = null } = {}) {
  const grup = new THREE.Group(); grup.name = 'elektrik';
  const direkler = [], teller = [], izgara = new Map(), K = 12;
  const yakinVar = (x, z, r) => { for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (const [px, pz] of izgara.get((Math.floor(x / K) + a) + ',' + (Math.floor(z / K) + c)) ?? []) if (Math.hypot(px - x, pz - z) < r) return true; return false; };
  const ekle = (x, z) => { const k = Math.floor(x / K) + ',' + Math.floor(z / K); if (!izgara.has(k)) izgara.set(k, []); izgara.get(k).push([x, z]); };
  const BOY = DIREK_BOY, mobil = !!AYAR.mobil;
  for (const y of yollar) {
    if (y.s !== 'sokak' && y.s !== 'ara') continue;
    if (y.cadde && !DOGU) continue; // bulvarın kendi direkleri var (ilce-cadde.js)
    let yan = y.cadde ? (y.ty < 0 ? -1 : 1) : H(y.p[0], y.p[1], 1) < 0.5 ? 1 : -1, ofs = y.g / 2 + 1.0; // refüjlü caddenin kolunda hep dış yan (sağ): içeride direk refüjün ortasına düşüyordu
    // direğin öte yanında 3 m'den yakın başka taşıt yolu varsa orası iki yolun arası (bölünmüş yolun dar aralığı): az olan yan seçilir, direk boş yere kayar
    const arada = (x, z, nx, nz) => !!yd && [0, -3, 3].every((k) => [0.9, 1.9].some((e) => yd.mesafe(x + nx * e + nz * k, z + nz * e - nx * k, TASIT) < 0)); // yan yana iki yol: 6 m boyunca (kavşak köşesi sayılmaz)
    if (yd && !y.cadde) { const say = { [-1]: 0, 1: 0 }; for (let i = 2; i < y.p.length; i += 2) { const dx = y.p[i] - y.p[i - 2], dz = y.p[i + 1] - y.p[i - 1], L = Math.hypot(dx, dz); if (L < 0.1) continue; for (let u = Math.min(10, L / 2); u < L; u += 15) for (const w of [-1, 1]) { const nx = (-dz / L) * w, nz = (dx / L) * w; if (arada(y.p[i - 2] + (dx / L) * u + nx * ofs, y.p[i - 1] + (dz / L) * u + nz * ofs, nx, nz)) say[w]++; } } if (say[yan] > say[-yan]) yan = -yan; }
    // evin tam önüne gelen direk yol boyunca en çok 10,5 m kayıp evlerin arasına ya da köşesine geçer; bitişik cephede yerinde kalır (sıra ve öbür direkler değişmez)
    const nokta = (i, u) => { // i. parçanın u. metresi; u parçanın dışındaysa komşu parçada sürer
      for (;;) { const dx = y.p[i] - y.p[i - 2], dz = y.p[i + 1] - y.p[i - 1], L = Math.hypot(dx, dz); if (u < 0 && i > 2) { i -= 2; u += Math.hypot(y.p[i] - y.p[i - 2], y.p[i + 1] - y.p[i - 1]); continue; } if (u > L && i + 2 < y.p.length) { i += 2; u -= L; continue; } if (u < 0 || u > L || L < 0.1) return null;
        const tx = dx / L, tz = dz / L; return { tx, tz, x: y.p[i - 2] + tx * u - tz * ofs * yan, z: y.p[i - 1] + tz * u + tx * ofs * yan }; } };
    const evOnu = (q) => { let v = 0; for (const o of [-1.2, 0, 1.2]) if ([1.6, 3.2, 4.8].some((d) => dizin.icinde(q.x + q.tx * o - q.tz * yan * d, q.z + q.tz * o + q.tx * yan * d))) v++; return v; };
    const uygun = (q) => !dizin.icinde(q.x, q.z) && !(yd && yd.mesafe(q.x, q.z) < 0.3) && !yakinVar(q.x, q.z, 14) && (y.cadde || !arada(q.x, q.z, -q.tz * yan, q.tx * yan));
    let s = 0, onceki = null, hedef = 10 + H(y.p[1], y.p[0], 2) * 20;
    for (let i = 2; i < y.p.length; i += 2) {
      const ax = y.p[i - 2], az = y.p[i - 1], bx = y.p[i], bz = y.p[i + 1], L = Math.hypot(bx - ax, bz - az);
      if (L < 0.1) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let u = 0; u < L; u += 1) {
        s += 1;
        if (s < hedef) continue;
        let x = ax + tx * u - tz * ofs * yan, z = az + tz * u + tx * ofs * yan, yx = tx, yz = tz;
        if (!y.cadde && arada(x, z, -tz * yan, tx * yan)) continue;
        hedef = s + 32 + H(ax + u, az, 3) * 8;
        if (Math.hypot(x - merkez[0], z - merkez[1]) > yaricap || !zemin.yakin.icinde(x, z, 80)) { onceki = null; continue; }
        if (dizin?.icinde(x, z) || (yd && yd.mesafe(x, z) < 0.3) || yakinVar(x, z, 14)) { onceki = null; continue; }
        let on = dizin ? evOnu({ x, z, tx, tz }) : 0;
        for (let e = 1.5; on && e < 11; e += 1.5) for (const w of [e, -e]) { const q = nokta(i, u + w), v = q && uygun(q) ? evOnu(q) : 3; if (v < on) { on = v; x = q.x; z = q.z; yx = q.tx; yz = q.tz; } }
        const y0 = zemin.y(x, z) + 0.1, d = { x, z, y: y0, yon: Math.atan2(yx, yz) };
        direkler.push(d); ekle(x, z);
        if (onceki && Math.hypot(onceki.x - x, onceki.z - z) < 60) teller.push([onceki, d]);
        onceki = d;
      }
    }
  }
  // direk (sokak-esya.js): beton gövde + travers (yola dik değil, yol boyunca: teller boyunca uzanır). Hepsi sade hâliyle; yakındakilere
  // izolatörü, payandası ve uyarı levhası olan ayrıntılısı giydirilir. ornek-yakin.js (telefon) uzakta sadeGeo'yu çizer: aynı geometri.
  const dg = esyaGeo((o) => elektrikDirekCiz(o, true)), sg = dg;
  const im = new THREE.InstancedMesh(dg, malzeme('bina', { vertexColors: true }), direkler.length);
  im.userData.sadeGeo = sg;
  const o = new THREE.Object3D();
  inceEngelEkle(zemin, { daire: direkler.map((d) => [d.x, d.z]) });
  direkler.forEach((d, i) => { o.position.set(d.x, d.y, d.z); o.rotation.set(0, d.yon, 0); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
  Object.assign(im, { castShadow: true, receiveShadow: false, name: 'elektrik_direkleri' });
  im.computeBoundingSphere();
  if (im.material.userData) im.material.userData.outlineParameters = { visible: false };
  grup.add(im, yakinGiydir(im, esyaGeo((o) => elektrikDirekCiz(o), mobil), mobil ? { R: 26, N: 6 } : { R: 75, N: 32 }));
  // teller: üç iletken, 8 parçalı sarkık eğri (orta noktada ~0,45 m sarkma)
  const T = [];
  for (const [a, b] of teller) {
    const ux = Math.sin(a.yon), uz = Math.cos(a.yon), vx = Math.sin(b.yon), vz = Math.cos(b.yon);
    for (const k of [-0.7, 0, 0.7]) {
      const ax = a.x + ux * k, az = a.z + uz * k, ay = a.y + BOY - 0.17, bx = b.x + vx * k, bz = b.z + vz * k, by = b.y + BOY - 0.17;
      const n = 8, sark = 0.45 + Math.hypot(bx - ax, bz - az) * 0.004;
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n, f = (t) => [ax + (bx - ax) * t, ay + (by - ay) * t - sark * 4 * t * (1 - t), az + (bz - az) * t];
        T.push(...f(t0), ...f(t1));
      }
    }
  }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); tg.computeBoundingSphere();
  // çizgi uzakta incelmez: uzaklıkla solar, 500 m'den sonra çizilmez (5 km'den bütün teller üst üste binip kasabayı siyah gösteriyordu)
  const telM = new THREE.LineBasicMaterial({ color: '#262626', transparent: true, opacity: 0.8, depthWrite: false });
  telM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vTelU;').replace('#include <project_vertex>', '#include <project_vertex>\nvTelU = -mvPosition.z;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTelU;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= clamp(45.0 / max(vTelU, 1.0), 0.0, 1.0) * smoothstep(500.0, 260.0, vTelU);\nif (diffuseColor.a < 0.01) discard;');
  };
  telM.customProgramCacheKey = () => 'kasaba-tel-1';
  const tel = new THREE.LineSegments(tg, telM);
  tel.name = 'elektrik_telleri';
  grup.add(tel);
  grup.userData.sayi = { direk: direkler.length, aciklik: teller.length };
  return grup;
}
