// Araç içi tasarım (ergonomik torpido, kadran/ibreler, orta konsol, kapı/tavan döşemesi, ayna, güneşlikler),
// oturan sürücü (9 ve 3 yönünde direksiyonla dönen kollar ve eller) ve 7 kanallı emissive lamba sistemi.
// Yerel eksenler: +Z ileri, +X sol (sürücü), +Y yukarı.
import { glbSurucuKur, glbSurucuSecili } from './glb-surucu.js'; // seçilen GLB oyuncu karakteri sürücü olarak
import * as THREE from './lib/three.module.js';

export const LAMBA = {
  FAR: 0,
  STOP: 1,
  GERI: 2,
  SOL_SINYAL: 3, // +X sol (arac-isiklari.js: sinyal === 1)
  SAG_SINYAL: 4, // -X sağ (arac-isiklari.js: sinyal === -1)
  PLAKA: 5,      // plaka lambası + taksi tepe ışığı
  IC: 6,         // gece gösterge aydınlatması, radyo, tavan lambası
};

export const C = (h) => (h instanceof THREE.Color ? h : new THREE.Color(h));

// Köşe renkli (+ isteğe bağlı lamba kanal UV'li) geometri biriktirici
export class Ag {
  constructor() { this.P = []; this.N = []; this.C = []; this.U = []; }

  ekle(geo, renk = '#ffffff', mat4 = null, lambaId = 0) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (mat4) g.applyMatrix4(mat4);
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal;
    const col = C(renk);
    for (let i = 0; i < pos.count; i++) {
      this.P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      this.N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      this.C.push(col.r, col.g, col.b);
      this.U.push(lambaId, 0);
    }
    if (g !== geo) g.dispose();
    geo.dispose();
    return this;
  }

  kutu(x0, x1, y0, y1, z0, z1, renk = '#ffffff', lambaId = 0) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    if (w < 1e-4 || h < 1e-4 || d < 1e-4) return this;
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate((x0 + x1) * 0.5, (y0 + y1) * 0.5, (z0 + z1) * 0.5);
    return this.ekle(g, renk, null, lambaId);
  }

  dortgen(a, b, c, d, renk = '#ffffff', ciftYon = false, lambaId = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx /= L; ny /= L; nz /= L;
    const col = C(renk);
    for (const q of [a, b, c, a, c, d]) {
      this.P.push(q[0], q[1], q[2]);
      this.N.push(nx, ny, nz);
      this.C.push(col.r, col.g, col.b);
      this.U.push(lambaId, 0);
    }
    if (ciftYon) {
      for (const q of [a, c, b, a, d, c]) {
        this.P.push(q[0], q[1], q[2]);
        this.N.push(-nx, -ny, -nz);
        this.C.push(col.r, col.g, col.b);
        this.U.push(lambaId, 0);
      }
    }
    return this;
  }

  boru(a, b, r, renk = '#ffffff', seg = 8, r2 = r, lambaId = 0) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    const L = A.distanceTo(B);
    if (L < 1e-4) return this;
    const g = new THREE.CylinderGeometry(r2, r, L, seg);
    const dir = B.clone().sub(A).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    const m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1));
    return this.ekle(g, renk, m, lambaId);
  }

  dikme(a, b, wx, wz, renk = '#ffffff', lambaId = 0) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    if (L < 1e-4) return this;
    const kx = wx * 0.5, kz = wz * 0.5;
    const p = [
      [a[0] - kx, a[1], a[2] - kz], [a[0] + kx, a[1], a[2] - kz],
      [a[0] + kx, a[1], a[2] + kz], [a[0] - kx, a[1], a[2] + kz],
    ];
    const q = [
      [b[0] - kx, b[1], b[2] - kz], [b[0] + kx, b[1], b[2] - kz],
      [b[0] + kx, b[1], b[2] + kz], [b[0] - kx, b[1], b[2] + kz],
    ];
    this.dortgen(p[0], p[1], q[1], q[0], renk, true, lambaId);
    this.dortgen(p[1], p[2], q[2], q[1], renk, true, lambaId);
    this.dortgen(p[2], p[3], q[3], q[2], renk, true, lambaId);
    this.dortgen(p[3], p[0], q[0], q[3], renk, true, lambaId);
    return this;
  }

  panel(bl, br, tr, tl, u0, u1, v0, v1, pay, renk, ciftYon = false, lambaId = 0) {
    const ux = br[0] - bl[0], uy = br[1] - bl[1], uz = br[2] - bl[2];
    const vx = tl[0] - bl[0], vy = tl[1] - bl[1], vz = tl[2] - bl[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const L = Math.hypot(nx, ny, nz) || 1;
    nx = (nx / L) * pay; ny = (ny / L) * pay; nz = (nz / L) * pay;
    const pt = (u, v) => [
      bl[0] + (br[0] - bl[0]) * u + (tl[0] - bl[0] + (tr[0] - tl[0] - (br[0] - bl[0])) * u) * v + nx,
      bl[1] + (br[1] - bl[1]) * u + (tl[1] - bl[1] + (tr[1] - tl[1] - (br[1] - bl[1])) * u) * v + ny,
      bl[2] + (br[2] - bl[2]) * u + (tl[2] - bl[2] + (tr[2] - tl[2] - (br[2] - bl[2])) * u) * v + nz,
    ];
    return this.dortgen(pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1), renk, ciftYon, lambaId);
  }

  geometri(renkli = true, uvli = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    if (renkli) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    if (uvli) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.computeBoundingSphere();
    return g;
  }
}

// 7 bağımsız emissive kanalını tek çizim çağrısında süren lamba malzemesi
// (far, stop/park, geri, sol sinyal, sağ sinyal, plaka/taksi, iç gösterge aydınlatması)
export function lambaMalzemesiKur() {
  const uL = { value: [0, 0, 0, 0, 0, 0, 0.14] };
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.08,
  });
  mat.userData.outlineParameters = { visible: false };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uL = uL;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLId;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvLId = uv.x;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uL[7];\nvarying float vLId;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        int li = int(clamp(floor(vLId + 0.5), 0.0, 6.0));
        float guc = li == 0 ? uL[0] : li == 1 ? uL[1] : li == 2 ? uL[2] : li == 3 ? uL[3] : li == 4 ? uL[4] : li == 5 ? uL[5] : uL[6];
        totalEmissiveRadiance += diffuseColor.rgb * guc;
      }`);
  };
  mat.customProgramCacheKey = () => 'agrida-lamba-v1';

  function guncelle(durum = {}) {
    const far = Number(durum.far) || 0;
    const stop = !!durum.stop;
    const geri = !!durum.geri;
    const sinyal = Number(durum.sinyal) || 0;
    const yanik = !!durum.sinyalYanik;
    const ic = !!durum.ic || far > 0;
    const a = uL.value;
    a[LAMBA.FAR] = far >= 2 ? 3.5 : far === 1 ? 2.0 : 0.0;
    a[LAMBA.STOP] = stop ? 3.2 : far > 0 ? 0.95 : 0.0;
    a[LAMBA.GERI] = geri ? 2.6 : 0.0;
    a[LAMBA.SOL_SINYAL] = (sinyal === 1 || sinyal === 2) && yanik ? 3.2 : 0.0;
    a[LAMBA.SAG_SINYAL] = (sinyal === -1 || sinyal === 2) && yanik ? 3.2 : 0.0;
    a[LAMBA.PLAKA] = far > 0 || durum.taksi ? 1.85 : 0.0; // taksi: serbestken tepe lambası (taksi.js)
    a[LAMBA.IC] = ic ? 1.45 : 0.16;
  }

  return { mat, guncelle, uL };
}

// Kadran yüzü: koyu fon + metal çerçeve + gece parlayan kademeli çizgiler + kırmızı devir bölgesi
function kadranCiz(icAg, lamAg, { cx, cy, z, r, cizgiSay = 9, kirmiziSon = 0, egimX = 0.16, renk = '#f2e4c2' }) {
  const m = new THREE.Matrix4().makeTranslation(cx, cy, z)
    .multiply(new THREE.Matrix4().makeRotationX(egimX));

  // Koyu kadran yüzü (-Z sürücüye bakar) + metal dış çerçeve
  const arkaM = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.005));
  icAg.ekle(new THREE.CylinderGeometry(r * 1.08, r * 1.08, 0.010, 20).rotateX(Math.PI / 2), '#101318', arkaM);
  icAg.ekle(new THREE.TorusGeometry(r * 1.05, 0.006, 5, 20), '#6d7480', m);

  // Işıklı iç halka (gece gösterge ışığıyla parlar)
  const onM = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.004));
  lamAg.ekle(new THREE.TorusGeometry(r * 0.94, 0.0038, 4, 20), renk, onM, LAMBA.IC);

  // Çevresel kademe çizgileri (-2.1 rad sol-alt → +2.1 rad sağ-alt)
  for (let i = 0; i < cizgiSay; i++) {
    const t = i / Math.max(1, cizgiSay - 1);
    const a = -2.1 + t * 4.2;
    const uzun = (i % 2 === 0) ? r * 0.28 : r * 0.16;
    const kalin = (i % 2 === 0) ? 0.0052 : 0.0032;
    const rr = r * 0.74;
    const c = (kirmiziSon > 0 && i >= cizgiSay - kirmiziSon) ? '#ff2a1a' : renk;
    const tm = m.clone()
      .multiply(new THREE.Matrix4().makeTranslation(-Math.sin(a) * rr, Math.cos(a) * rr, -0.006))
      .multiply(new THREE.Matrix4().makeRotationZ(a));
    lamAg.ekle(new THREE.BoxGeometry(kalin, uzun, 0.003), c, tm, LAMBA.IC);
  }
  // Merkez iğne şapkası
  const kapM = m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, -0.013));
  icAg.ekle(new THREE.CylinderGeometry(r * 0.13, r * 0.15, 0.008, 10).rotateX(Math.PI / 2), '#2e333c', kapM);
}

// 3 kollu ergonomik direksiyon + saat 9 ve 3'te kavrayan eller ve simetrik önkollar (direksiyon grubunun çocuğu!)
// Yerel eksen: +Z sürücüye doğru (direksiyon kolonu ekseni), +Y yukarı (12 yönü), -X sol (9 yönü), +X sağ (3 yönü).
// direksiyon.rotation.z = +açı → sürücü bakışından sola dönüş!
// Sürücü oyuncu karakteridir (oyuncu-karakter.js): siyah deri ceket, koyu gri tişört, kot, koyu gri spor ayakkabı, sakal
// (araçların cfg.ceketRenk'i artık kullanılmıyor: kabindeki sürücü her zaman oyuncu)
const OYUNCU = { ceket: '#17171a', manset: '#101012', ten: '#cd9068', ten2: '#b8805c', tisort: '#3b3b3e', kot: '#26344f', ayakkabi: '#3a3b3f', sac: '#241b17', sakal: '#2a201a' };
function direksiyonVeEllerKur({ R, mobil, icM, koltukRenk = OYUNCU.ceket, tenRenk = OYUNCU.ten }) {
  const ag = new Ag(), elAg = new Ag(), bilekler = [];
  const SIMID = '#1b1d22', DIKIS = '#2d3139', GOBEK = '#23262d', KROM = '#8d939d';
  const TEN = tenRenk, TEN2 = OYUNCU.ten2, KOL = koltukRenk, MANS = OYUNCU.manset;
  const seg = mobil ? 18 : 26;

  // 1) Direksiyon simidi + göbek + 3 kol (üst 10–2 aralığı kadranlar için tamamen açık!)
  ag.ekle(new THREE.TorusGeometry(R, 0.020, mobil ? 6 : 8, seg), SIMID);
  ag.ekle(new THREE.CylinderGeometry(R * 0.28, R * 0.32, 0.044, 12).rotateX(Math.PI / 2).translate(0, -0.01, -0.012), GOBEK);
  ag.kutu(-R * 0.16, R * 0.16, -0.030, 0.014, 0.008, 0.020, DIKIS);
  ag.kutu(-R * 0.09, R * 0.09, -0.013, -0.004, 0.018, 0.024, KROM);
  ag.kutu(-R + 0.02, -R * 0.24, -0.016, 0.012, -0.016, 0.006, DIKIS);
  ag.kutu(R * 0.24, R - 0.02, -0.016, 0.012, -0.016, 0.006, DIKIS);
  ag.kutu(-0.020, 0.020, -R + 0.02, -R * 0.22, -0.016, 0.006, DIKIS);

  // 2) Saat 9 (-X, sol el) ve saat 3 (+X, sağ el) elleri + kavrayan parmaklar + bilek ve manşet (ayrı ağ: eller direksiyonla
  //    en çok ~35° döner, sonra simit ellerin altında kayar). Ön kol her karede manşetten dirseğe uzatılır (aracIciKur).
  for (const s of [-1, 1]) {
    const hx = s * R;
    // Avuç içi (simidin dış yanına sarılı, yuvarlatılmış bileşenler)
    elAg.kutu(hx + (s > 0 ? -0.016 : -0.026), hx + (s > 0 ? 0.026 : 0.016), -0.042, 0.038, -0.012, 0.042, TEN);
    // Simidin arkasını saran 3 parmak boğumu
    for (let f = -1; f <= 1; f++) {
      elAg.boru(
        [hx + s * 0.012, f * 0.024, -0.004],
        [hx - s * 0.016, f * 0.024, -0.028],
        0.011, TEN2, 5, 0.009,
      );
    }
    // Başparmak (simidin üst/iç yanına doğal yaslı)
    elAg.boru([hx - s * 0.008, 0.016, 0.022], [hx - s * 0.020, 0.052, 0.012], 0.012, TEN, 6, 0.0095);
    // Bilek + manşet (ön kol buradan dirseğe uzanır)
    elAg.boru([hx + s * 0.006, -0.022, 0.040], [hx + s * 0.018, -0.062, 0.115], 0.025, TEN2, 6, 0.028);
    elAg.boru([hx + s * 0.016, -0.058, 0.105], [hx + s * 0.026, -0.086, 0.160], 0.035, MANS, 7, 0.037);
    bilekler.push([hx + s * 0.024, -0.082, 0.152]);
  }

  const simit = new THREE.Mesh(ag.geometri(true, false), icM);
  simit.castShadow = false; simit.receiveShadow = true; simit.name = 'direksiyon';
  const eller = new THREE.Mesh(elAg.geometri(true, false), icM);
  eller.castShadow = false; eller.receiveShadow = true; eller.name = 'surucu_eller';
  return { simit, eller, bilekler, kolRenk: KOL };
}

// Oturan çizim sürücü: gövde + omuzlar + bacaklar ve gizlenebilir kafa (ayrı Mesh). ayri: gövde ayrı Mesh olur (GLB sürücü
// yüklenince gizlenir; bir çizim çağrısı); değilse eskisi gibi iç mekân ağına (hedefAg) birleşir, govde null döner.
function surucuEkle(hedefAg, { ex, ey, ez, yTaban, icM, koltukRenk = OYUNCU.ceket, tenRenk = OYUNCU.ten, mobil = false, ayri = false }) {
  const PANT = OYUNCU.kot, AYAK = OYUNCU.ayakkabi, SAC = OYUNCU.sac, YAKA = OYUNCU.tisort;
  const zSirt = ez - 0.11;
  const yOtur = yTaban + 0.24;
  const yOmuz = ey - 0.18;
  const icAg = ayri ? new Ag() : hedefAg; // gövde ağı

  // Gövde (ceket / gömlek — kabin kamerası (ex, ey, ez) tam üstünde, hiçbir zaman görüşe girmez)
  icAg.kutu(ex - 0.19, ex + 0.19, yOtur, yOmuz, zSirt - 0.06, zSirt + 0.12, koltukRenk);
  icAg.kutu(ex - 0.08, ex + 0.08, yOmuz - 0.05, yOmuz + 0.03, zSirt + 0.02, zSirt + 0.11, YAKA);
  icAg.kutu(ex - 0.055, ex + 0.055, yOtur + 0.02, yOmuz - 0.04, zSirt + 0.10, zSirt + 0.123, YAKA); // açık ceketin önünde tişört
  // Omuz yuvarlakları (üst kollar omuzdan dirseğe iner)
  for (const s of [-1, 1]) {
    icAg.boru([ex + s * 0.20, yOmuz - 0.03, zSirt + 0.03], [ex + s * 0.24, yOmuz - 0.20, zSirt + 0.22], 0.052, koltukRenk, 6, 0.046);
  }
  // Uyluklar ve alt bacaklar (pedallara uzanır)
  for (const s of [-1, 1]) {
    const bx = ex + s * 0.10;
    icAg.boru([bx, yOtur + 0.04, zSirt + 0.08], [bx, yOtur + 0.05, zSirt + 0.44], 0.068, PANT, 6, 0.058);
    icAg.boru([bx, yOtur + 0.05, zSirt + 0.44], [bx, yTaban + 0.08, zSirt + 0.56], 0.052, PANT, 6, 0.044);
    icAg.kutu(bx - 0.045, bx + 0.045, yTaban + 0.03, yTaban + 0.09, zSirt + 0.52, zSirt + 0.68, AYAK);
  }

  // Sürücü kafası + boyun + saç (ayrı Mesh → icGorunum(true) ile anında gizlenir!)
  const kAg = new Ag();
  kAg.boru([ex, yOmuz, zSirt + 0.04], [ex, ey - 0.08, ez - 0.03], 0.048, tenRenk, 7, 0.045);
  kAg.ekle(new THREE.IcosahedronGeometry(0.105, mobil ? 1 : 2).scale(0.92, 1.08, 0.98).translate(ex, ey, ez - 0.03), tenRenk);
  kAg.ekle(new THREE.IcosahedronGeometry(0.112, mobil ? 1 : 2).scale(0.96, 0.74, 1.04).translate(ex, ey + 0.062, ez - 0.048), SAC);
  kAg.ekle(new THREE.IcosahedronGeometry(0.100, mobil ? 0 : 2).scale(0.95, 0.62, 1.0).translate(ex, ey - 0.052, ez - 0.022), OYUNCU.sakal); // kısa sakal
  const kafa = new THREE.Mesh(kAg.geometri(true, false), icM);
  kafa.castShadow = false;
  kafa.name = 'surucu_kafa';
  let govde = null;
  if (ayri) {
    govde = new THREE.Mesh(icAg.geometri(true, false), icM);
    govde.castShadow = false; govde.receiveShadow = true; govde.name = 'surucu_govde';
  }
  return { govde, kafa };
}

// Ana araç içi kurucu: tüm 7 araç için ergonomik torpido, kadran/ibreler, konsol, kapı/tavan, sürücü ve direksiyon
export function aracIciKur(grup, korunan, icAg, lamAg, icM, lambaM, cfg, sec = {}) {
  const sade = sec.ic === false;
  const mobil = !!sec.mobil;
  const [ex, ey, ez] = cfg.goz;
  const en = cfg.en;
  const hw = en * 0.5;
  const yTaban = cfg.yTaban;
  const R = cfg.direksiyonR ?? 0.19;
  const kolonEgim = cfg.kolonEgim ?? 0.38;
  const maxKmh = cfg.maxKmh ?? 180;
  const maxRpm = cfg.maxRpm ?? 7000;
  const acikKabin = !!cfg.acikKabin;
  // cfg.yalnizSurucu: modern kokpit (arac-kokpit.js) torpido, göstergeler, konsol, kapı ve koltukları kendisi çizer; burada
  // yalnız direksiyon, sürücü ve eller kurulur. Gösterge yazımı cfg.ibreler'e, iç görünüm cfg.icGorunum'a iletilir.
  const yalniz = !!cfg.yalnizSurucu;

  // Ergonomik ölçüler (gözden 0,62 m önde, 0,31 m aşağıda direksiyon; 0,78 m önde kadranlar — arkadaki panelden net önde!)
  const sx = ex;
  const sy = ey - (cfg.direksiyonAsagi ?? 0.31);
  const sz = ez + (cfg.direksiyonIleri ?? 0.62);
  const gz = sz + 0.16;
  const gy = ey - (cfg.kadranAsagi ?? 0.21);
  const zSirt = ez - 0.16;

  // Renk paleti (iç mekân dokusu: mat koyu torpido, sıcak gri tavan, kumaş koltuk)
  const TORP_UST = '#23262c', TORP_ALT = '#32363f', KONSOL = '#1d2026', METAL = '#6c727c';
  const KOLTUK1 = cfg.koltukRenk ?? '#39414f', KOLTUK2 = '#475163', TAVAN = '#bfb9ac', KAPI_IC = '#2f333c';

  // ---- 1) SADE İÇ MEKÂN (trafik / park araçları: sec.ic === false) ----
  if (sade) {
    if (!acikKabin) {
      icAg.kutu(-hw, hw, yTaban, yTaban + 0.04, zSirt - 0.30, sz + 0.32, '#1e2026');
      icAg.kutu(-hw + 0.02, hw - 0.02, sy - 0.16, gy + 0.07, sz + 0.14, sz + 0.36, TORP_UST);
      // Basit koltuklar
      for (const cx of (cfg.tekKoltuk ? [ex] : [ex, -ex])) {
        icAg.kutu(cx - 0.20, cx + 0.20, yTaban + 0.05, yTaban + 0.22, zSirt, zSirt + 0.42, KOLTUK1);
        icAg.kutu(cx - 0.19, cx + 0.19, yTaban + 0.20, ey - 0.10, zSirt - 0.04, zSirt + 0.06, KOLTUK2);
      }
    }
    const dirG = new THREE.Group();
    dirG.position.set(sx, sy, sz);
    dirG.rotation.set(-kolonEgim, Math.PI, 0, 'YXZ');
    grup.add(dirG);
    const bosIbre = { hiz() {}, devir() {} };
    return {
      direksiyon: dirG,
      ibreler: bosIbre,
      kabinGoz: (v) => v.set(ex, ey, ez).applyMatrix4(grup.matrixWorld),
      icGorunum() {},
    };
  }

  // ---- 2) AYRINTILI TORPİDO, ORTA KONSOL, KAPI VE TAVAN DÖŞEMESİ ----
  if (yalniz) {
    // modern kokpit: torpido, konsol, kapı, tavan ve koltuklar arac-kokpit.js'te
  } else if (acikKabin) {
    // TRAKTÖR: sağlam metal gösterge konsolu (kadranlar gz'de, metal gövde gz+0.026 arkasında → tüm kadranlar net görünür!)
    icAg.kutu(-0.27, 0.27, sy - 0.22, gy + 0.10, gz + 0.026, gz + 0.26, '#24272d');
    icAg.kutu(-0.29, 0.29, gy + 0.08, gy + 0.13, gz - 0.04, gz + 0.26, '#1a1c20'); // üst siperlik
    icAg.kutu(-0.28, -0.24, gy - 0.09, gy + 0.10, gz - 0.02, gz + 0.04, '#1a1c20');
    icAg.kutu(0.24, 0.28, gy - 0.09, gy + 0.10, gz - 0.02, gz + 0.04, '#1a1c20');
    // Direksiyon kolonu borusu
    icAg.boru([sx, sy - 0.03, sz + 0.04], [sx, sy - 0.28, gz + 0.06], 0.032, '#1a1c20', 8);
    // El gazı kolu + ikaz düğmesi
    icAg.boru([sx - 0.18, gy - 0.02, gz + 0.01], [sx - 0.25, gy + 0.06, sz + 0.04], 0.010, '#8d929a', 5);
    icAg.ekle(new THREE.SphereGeometry(0.018, 6, 5).translate(sx - 0.25, gy + 0.065, sz + 0.035), '#c93824');
    // Yaylı traktör koltuğu (sırt gözün 16 cm arkasında)
    icAg.kutu(ex - 0.23, ex + 0.23, yTaban + 0.14, yTaban + 0.26, zSirt, zSirt + 0.38, '#1f2228');
    icAg.kutu(ex - 0.22, ex + 0.22, yTaban + 0.24, ey - 0.20, zSirt - 0.06, zSirt + 0.04, '#262930');
    // Hidrolik yan kumanda kolları (sağ çamurluk yanı)
    icAg.boru([-0.34, yTaban + 0.10, zSirt + 0.18], [-0.36, yTaban + 0.44, zSirt + 0.22], 0.012, METAL, 5);
    icAg.ekle(new THREE.SphereGeometry(0.022, 6, 5).translate(-0.36, yTaban + 0.45, zSirt + 0.22), '#d89b24');
  } else {
    // KAPALI KABİN: basamaklı/kavisli torpido + gösterge siperliği + orta konsol + kapı & tavan döşemesi
    const zTorpArka = gz + 0.032; // tüm kadranlar (gz) torpidonun önünde, asla gömülmez!
    const zTorpOn = Math.max(zTorpArka + 0.22, cfg.zOnCamAlt ?? (zTorpArka + 0.28));
    const yTorpUst = gy + 0.082;
    const yTorpAlt = sy - 0.24;

    // Zemin halısı (ön/arka) + ön ayak bölmesi mat koyu duvarı (dış gövde boyası içeri sızmaz!) + 3 pedal
    icAg.kutu(-hw, hw, yTaban, yTaban + 0.04, (cfg.zArka ?? zSirt - 0.40), zTorpOn, '#181a1f');
    icAg.kutu(-hw + 0.02, hw - 0.02, yTaban + 0.02, yTorpAlt + 0.06, zTorpOn - 0.06, zTorpOn - 0.01, '#181a1f');
    for (const px of [ex + 0.11, ex, ex - 0.11]) {
      icAg.kutu(px - 0.024, px + 0.024, yTaban + 0.10, yTaban + 0.18, zTorpArka + 0.12, zTorpArka + 0.14, '#2f343d');
    }

    // Alt torpido gövdesi + üst basamaklı kavisli katman (düz levha değil!)
    icAg.kutu(-hw + 0.02, hw - 0.02, yTorpAlt, yTorpUst - 0.055, zTorpArka + 0.02, zTorpOn, TORP_ALT);
    icAg.kutu(-hw + 0.02, hw - 0.02, yTorpUst - 0.06, yTorpUst, zTorpArka - 0.01, zTorpOn + 0.02, TORP_UST);
    // Kavisli gösterge siperliği (kadranları üstten ve iki yandan saran derin vizör)
    icAg.kutu(ex - 0.22, ex + 0.22, yTorpUst - 0.01, yTorpUst + 0.045, gz - 0.045, zTorpArka + 0.16, TORP_UST);
    icAg.kutu(ex - 0.23, ex - 0.19, gy - 0.09, yTorpUst + 0.045, gz - 0.04, zTorpArka + 0.08, TORP_UST);
    icAg.kutu(ex + 0.19, ex + 0.23, gy - 0.09, yTorpUst + 0.045, gz - 0.04, zTorpArka + 0.08, TORP_UST);
    // Gösterge yuvası koyu arka yüzeyi (kadranların tam 3 cm arkasında → sıfır gömülme!)
    icAg.kutu(ex - 0.20, ex + 0.20, gy - 0.095, yTorpUst + 0.02, zTorpArka - 0.004, zTorpArka + 0.03, '#0e1015');

    // Direksiyon kolonu + sinyal/silecek kumanda kolları
    icAg.boru([sx, sy - 0.01, sz + 0.04], [sx, sy - 0.11, gz + 0.02], 0.042, '#1b1d22', 8);
    icAg.boru([sx + 0.04, sy + 0.01, sz + 0.07], [sx + 0.17, sy + 0.04, sz + 0.06], 0.009, '#191b20', 5); // sinyal kolu
    icAg.boru([sx - 0.04, sy + 0.01, sz + 0.07], [sx - 0.17, sy + 0.04, sz + 0.06], 0.009, '#191b20', 5); // silecek kolu

    // Orta konsol (havalandırma ızgaraları, radyo/kasetçalar, klima, dörtlü düğmesi)
    const kx = 0;
    icAg.kutu(kx - 0.15, kx + 0.15, yTaban + 0.04, yTorpUst - 0.03, zTorpArka + 0.01, zTorpArka + 0.18, KONSOL);
    // Çift havalandırma ızgarası + yatay panjur çıtaları
    for (const s of [-1, 1]) {
      const vx = kx + s * 0.065;
      icAg.kutu(vx - 0.048, vx + 0.048, gy - 0.01, gy + 0.045, zTorpArka, zTorpArka + 0.02, '#111317');
      for (let i = 0; i < 3; i++) {
        icAg.kutu(vx - 0.042, vx + 0.042, gy + i * 0.016, gy + 0.005 + i * 0.016, zTorpArka - 0.004, zTorpArka + 0.006, '#3a3f4a');
      }
    }
    // Yan kenar havalandırma ızgaraları (sol/sağ)
    for (const s of [-1, 1]) {
      const vx = s * (hw - 0.09);
      icAg.kutu(vx - 0.042, vx + 0.042, gy - 0.02, gy + 0.035, zTorpArka + 0.02, zTorpArka + 0.04, '#121418');
    }
    // Radyo / teyp ünitesi + gece parlayan frekans ekranı + 2 çevirmeli düğme
    const ry = gy - 0.075;
    icAg.kutu(kx - 0.11, kx + 0.11, ry - 0.035, ry + 0.035, zTorpArka - 0.005, zTorpArka + 0.025, '#14161b');
    lamAg.kutu(kx - 0.068, kx + 0.068, ry - 0.010, ry + 0.018, zTorpArka - 0.009, zTorpArka - 0.003, '#4ce0a8', LAMBA.IC);
    icAg.ekle(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 8).rotateX(Math.PI / 2).translate(kx - 0.088, ry, zTorpArka - 0.010), METAL);
    icAg.ekle(new THREE.CylinderGeometry(0.013, 0.013, 0.016, 8).rotateX(Math.PI / 2).translate(kx + 0.088, ry, zTorpArka - 0.010), METAL);
    // Dörtlü flaşör kırmızı düğmesi + kalorifer kumandaları
    lamAg.kutu(kx - 0.016, kx + 0.016, ry + 0.044, ry + 0.062, zTorpArka - 0.008, zTorpArka, '#e63224', LAMBA.IC);
    for (let i = -1; i <= 1; i++) {
      icAg.ekle(new THREE.CylinderGeometry(0.014, 0.014, 0.014, 8).rotateX(Math.PI / 2).translate(kx + i * 0.055, ry - 0.065, zTorpArka - 0.008), '#3d424c');
    }
    // Yolcu torpido gözü kapağı + tutamak
    icAg.kutu(-hw + 0.08, -0.18, yTorpAlt + 0.04, gy - 0.01, zTorpArka + 0.04, zTorpArka + 0.07, '#282c34');
    icAg.kutu(-hw * 0.56 - 0.04, -hw * 0.56 + 0.04, gy - 0.045, gy - 0.028, zTorpArka + 0.03, zTorpArka + 0.05, METAL);

    // Orta tünel + vites kolu (körük + topuz) + el freni kolu
    const yTunel = yTaban + 0.14;
    const zVites = sz - 0.06;
    icAg.kutu(-0.12, 0.12, yTaban + 0.03, yTunel, zSirt - 0.05, zTorpArka + 0.14, '#20232a');
    icAg.ekle(new THREE.ConeGeometry(0.052, 0.09, 8).translate(0, yTunel + 0.045, zVites), '#181a1f'); // körük
    icAg.boru([0, yTunel + 0.06, zVites], [0.01, yTunel + 0.28, zVites + 0.03], 0.009, METAL, 6);
    icAg.ekle(new THREE.SphereGeometry(0.026, 8, 6).translate(0.01, yTunel + 0.295, zVites + 0.032), '#17191d'); // vites topuzu
    // El freni kolu + krom kilit düğmesi
    const zElFren = zSirt + 0.18;
    icAg.boru([-0.03, yTunel + 0.01, zElFren - 0.06], [-0.03, yTunel + 0.09, zElFren + 0.14], 0.016, '#1a1c21', 6);
    icAg.ekle(new THREE.CylinderGeometry(0.008, 0.008, 0.018, 6).rotateX(Math.PI / 2).translate(-0.03, yTunel + 0.095, zElFren + 0.15), METAL);

    // Kapı içi döşemeleri, kolçaklar, kapı kolları ve cam açma kolu (üst kenar pencere alt çizgisini ASLA geçmez!)
    if (!mobil) {
      const yKapiUst = Math.min(gy + 0.01, (cfg.yCamAlt ?? (gy + 0.01)) - 0.005);
      for (const s of [-1, 1]) {
        const dx = s * (hw - 0.025);
        icAg.kutu(dx - 0.02, dx + 0.02, yTaban + 0.06, yKapiUst, zSirt - 0.08, zTorpArka + 0.08, KAPI_IC);
        // Kolçak çıkıntısı
        const yKolcak = Math.min(yTaban + 0.36, yKapiUst - 0.14);
        icAg.kutu(dx - s * 0.052, dx, yKolcak - 0.025, yKolcak + 0.025, zSirt + 0.04, zSirt + 0.44, '#22252c');
        // İç kapı açma kolu (krom)
        icAg.kutu(dx - s * 0.034, dx - s * 0.010, yKapiUst - 0.12, yKapiUst - 0.085, zSirt + 0.34, zSirt + 0.44, METAL);
        // Cam açma kolu / anahtar
        icAg.kutu(dx - s * 0.030, dx - s * 0.010, yKolcak + 0.02, yKolcak + 0.055, zSirt + 0.42, zSirt + 0.50, '#181a1f');
      }
    }

    // Tavan döşemesi + tavan lambası + iç dikiz aynası + güneşlikler
    const yTav = cfg.yTavan ?? (ey + 0.24);
    const zTavOn = cfg.zOnCamUst ?? (sz + 0.10);
    const zTavArka = cfg.zTavanArka ?? (zSirt - 0.50);
    // cfg.tavansiz (üstü açık roadster): döşeme ve tavan lambası yok; ayna ve güneşlikler ön cam üst çıtasında kalır
    if (!cfg.tavansiz) {
      icAg.dortgen([-hw + 0.10, yTav, zTavOn], [hw - 0.10, yTav, zTavOn], [hw - 0.10, yTav, zTavArka], [-hw + 0.10, yTav, zTavArka], TAVAN, true);
      // Tavan iç aydınlatma lambası (durum.ic ile sıcak yanar!)
      icAg.kutu(-0.075, 0.075, yTav - 0.022, yTav, ez + 0.10, ez + 0.24, '#363a42');
      lamAg.kutu(-0.055, 0.055, yTav - 0.026, yTav - 0.016, ez + 0.12, ez + 0.22, '#ffe4a8', LAMBA.IC);
    }

    // İç dikiz aynası (ön cam üst ortasında saplı ayna)
    const zAyna = zTavOn - 0.04;
    const yAyna = yTav - 0.085;
    icAg.boru([0, yTav, zTavOn - 0.01], [0, yAyna + 0.02, zAyna], 0.008, '#1b1d22', 5);
    icAg.kutu(-0.105, 0.105, yAyna - 0.030, yAyna + 0.030, zAyna - 0.008, zAyna + 0.012, '#1d2026');
    icAg.kutu(-0.096, 0.096, yAyna - 0.024, yAyna + 0.024, zAyna - 0.011, zAyna - 0.006, '#7a8a98'); // ayna camı

    // Güneşlikler (sol ve sağ ön cam üstünde)
    for (const s of [-1, 1]) {
      const gx0 = s > 0 ? 0.14 : -(hw - 0.16);
      const gx1 = s > 0 ? (hw - 0.16) : -0.14;
      if (gx1 - gx0 > 0.10) {
        icAg.kutu(gx0, gx1, yTav - 0.055, yTav - 0.010, zTavOn - 0.03, zTavOn + 0.01, '#a9a295');
      }
    }

    // Minibüs tavan tutamakları (çift krom boru + asılı tutamak halkaları)
    if (cfg.tutamaklar) {
      for (const s of [-1, 1]) {
        const tx = s * 0.42;
        icAg.boru([tx, yTav - 0.10, zTavArka + 0.30], [tx, yTav - 0.10, ez - 0.35], 0.014, METAL, 6);
        for (let z = ez - 0.55; z > zTavArka + 0.40; z -= 0.85) {
          icAg.boru([tx, yTav, z], [tx, yTav - 0.10, z], 0.010, METAL, 5);
          icAg.kutu(tx - 0.012, tx + 0.012, yTav - 0.26, yTav - 0.10, z - 0.014, z + 0.014, '#24272e');
        }
      }
    }

    // Ön koltuklar (sürücü + yolcu; sürücü başlığı gözün 17 cm arkasında → kameraya ASLA girmez!)
    if (!cfg.koltuklarDisarda) {
      for (const cx of (cfg.tekKoltuk ? [ex] : [ex, -ex])) {
        icAg.kutu(cx - 0.21, cx + 0.21, yTaban + 0.05, yTaban + 0.22, zSirt, zSirt + 0.42, KOLTUK1);
        icAg.kutu(cx - 0.20, cx + 0.20, yTaban + 0.20, ey - 0.12, zSirt - 0.05, zSirt + 0.04, KOLTUK2);
        // Başlık (kameradan 17 cm geride)
        icAg.kutu(cx - 0.10, cx + 0.10, ey - 0.07, ey + 0.06, zSirt - 0.06, zSirt + 0.01, KOLTUK1);
      }
      if (cfg.arkaKoltukZ !== null && cfg.arkaKoltukZ !== undefined) {
        const az = cfg.arkaKoltukZ;
        icAg.kutu(-hw + 0.08, hw - 0.08, yTaban + 0.06, yTaban + 0.24, az - 0.22, az + 0.20, KOLTUK1);
        icAg.kutu(-hw + 0.08, hw - 0.08, yTaban + 0.22, yTaban + 0.66, az - 0.28, az - 0.18, KOLTUK2);
      }
    }
  }

  // ---- 3) KADRANLAR (Hız, Devir, Yakıt, Hararet + Yeşil Sinyal Okları + Uzun Far İkazı) ----
  // (yalnizSurucu: dijital gösterge kokpitte; burada kadran ve ibre yok)
  let ibreIM = null, ibreler;
  if (yalniz) {
    ibreler = {
      hiz(kmh) { kollariGuncelle?.(); cfg.ibreler?.hiz?.(kmh); },
      devir(rpm) { cfg.ibreler?.devir?.(rpm); },
      vites(v) { cfg.ibreler?.vites?.(v); },
    };
  } else {
    const kadranEgim = acikKabin ? 0.20 : 0.12;
    const rAna = acikKabin ? 0.064 : 0.066;
    const xHiz = ex + 0.082;
    const xDev = ex - 0.082;
    kadranCiz(icAg, lamAg, { cx: xHiz, cy: gy, z: gz, r: rAna, cizgiSay: 9, kirmiziSon: 0, egimX: kadranEgim, renk: '#f4e5c0' });
    kadranCiz(icAg, lamAg, { cx: xDev, cy: gy, z: gz, r: rAna, cizgiSay: 8, kirmiziSon: 2, egimX: kadranEgim, renk: '#f4e5c0' });
    // Küçük yakıt (üst-orta) ve sıcaklık (alt-orta) kadranları
    kadranCiz(icAg, lamAg, { cx: ex, cy: gy + 0.032, z: gz, r: 0.024, cizgiSay: 5, kirmiziSon: 0, egimX: kadranEgim, renk: '#d8e6f4' });
    kadranCiz(icAg, lamAg, { cx: ex, cy: gy - 0.030, z: gz, r: 0.024, cizgiSay: 5, kirmiziSon: 1, egimX: kadranEgim, renk: '#d8e6f4' });

    // Gösterge paneli yeşil sol/sağ sinyal okları + mavi uzun far ikazı (lambalar() ile gerçek zamanlı yanar!)
    lamAg.kutu(ex + 0.026, ex + 0.050, gy + 0.060, gy + 0.072, gz - 0.015, gz - 0.008, '#2cf052', LAMBA.SOL_SINYAL);
    lamAg.kutu(ex - 0.050, ex - 0.026, gy + 0.060, gy + 0.072, gz - 0.015, gz - 0.008, '#2cf052', LAMBA.SAG_SINYAL);
    lamAg.kutu(ex - 0.009, ex + 0.009, gy + 0.060, gy + 0.072, gz - 0.015, gz - 0.008, '#3898ff', LAMBA.FAR);

    // ---- 4) CANLI DÖNEN İBRELER (4 ibre tek InstancedMesh = 1 çizim, lambaM paylaşır!) ----
    const ibreAg = new Ag();
    // İbre geometrisi: merkez (0,0,0) → +Y ucuna sivrilen parlak turuncu-kırmızı çubuk (gece LAMBA.IC ile parlar!)
    ibreAg.dortgen([-0.0042, -0.010, 0], [0.0042, -0.010, 0], [0.0014, 0.054, 0], [-0.0014, 0.054, 0], '#ff3d1f', true, LAMBA.IC);
    ibreIM = new THREE.InstancedMesh(ibreAg.geometri(true, true), lambaM, 4);
    ibreIM.frustumCulled = false;
    ibreIM.castShadow = false;
    ibreIM.name = 'ibreler';
    // Dış kamerada gizli (çizim çağrısı tasarrufu), kabin kamerasında (icGorunum(true)) açık!
    ibreIM.visible = false;
    grup.add(ibreIM);
    korunan.add(ibreIM);

    const _m = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4(), _sc = new THREE.Matrix4();
    const ibreYerlestir = (idx, cx, cy, z, olcek, aci) => {
      _m.makeTranslation(cx, cy, z);
      _r.makeRotationX(kadranEgim);
      _m.multiply(_r);
      _t.makeTranslation(0, 0, -0.012);
      _m.multiply(_t);
      _r.makeRotationZ(aci);
      _m.multiply(_r);
      _sc.makeScale(olcek, olcek, 1);
      _m.multiply(_sc);
      ibreIM.setMatrixAt(idx, _m);
      ibreIM.instanceMatrix.needsUpdate = true;
    };
    // Başlangıç konumları: hız 0, rölanti 850 rpm, yakıt %78, hararet orta
    ibreYerlestir(0, xHiz, gy, gz, rAna / 0.064, -2.1);
    ibreYerlestir(1, xDev, gy, gz, rAna / 0.064, -2.1 + (850 / maxRpm) * 4.2);
    ibreYerlestir(2, ex, gy + 0.032, gz, 0.36, 0.95);
    ibreYerlestir(3, ex, gy - 0.030, gz, 0.36, -0.15);

    ibreler = {
      hiz(kmh) {
        kollariGuncelle?.(); // kabin.js her karede direksiyonu çevirip ibreleri yazar: eller ve ön kollar da burada izler
        const oran = Math.max(0, Math.min(1, (Number(kmh) || 0) / maxKmh));
        ibreYerlestir(0, xHiz, gy, gz, rAna / 0.064, -2.1 + oran * 4.2);
      },
      devir(rpm) {
        const oran = Math.max(0, Math.min(1, (Number(rpm) || 0) / maxRpm));
        ibreYerlestir(1, xDev, gy, gz, rAna / 0.064, -2.1 + oran * 4.2);
      },
    };
  }

  // ---- 5) DİREKSİYON + ELLER (yerel Z ekseni kolon ekseni; +rotation.z sola döner!) ----
  const dirKok = new THREE.Group();
  dirKok.position.set(sx, sy, sz);
  dirKok.rotation.set(-kolonEgim, Math.PI, 0, 'YXZ');
  const { simit: direksiyon, eller, bilekler, kolRenk } = direksiyonVeEllerKur({ R, mobil, icM, koltukRenk: OYUNCU.ceket });
  dirKok.add(direksiyon);
  grup.add(dirKok);
  // eller: direksiyonla en çok ±0,6 rad (~35°) döner; fazlasında simit ellerin altında kayar (el değiştirme gibi)
  const elKok = new THREE.Group();
  elKok.add(eller); dirKok.add(elKok);
  // ön kollar: dirsekten (sürücünün üst kolunun ucu) manşete; her karede uzunluk ve yön yeniden (kopma ya da dönme olmaz)
  const kolAg = new Ag(); kolAg.boru([0, 0, 0], [0, 1, 0], 0.033, kolRenk, 7, 0.041);
  const kolGeo = kolAg.geometri(true, false);
  const kollar = [0, 1].map(() => { const m = new THREE.Mesh(kolGeo, icM); m.castShadow = false; m.receiveShadow = true; m.name = 'surucu_onkol'; grup.add(m); korunan.add(m); return m; }); // korunan: birleştirmeye girmez (her karede hareket eder)
  const dirsekler = [-1, 1].map((s) => new THREE.Vector3(ex + s * 0.24, ey - 0.38, ez + 0.11)); // surucuEkle: omuzdan inen üst kolun ucu
  const _bv = new THREE.Vector3(), _yv = new THREE.Vector3(0, 1, 0), _dv = new THREE.Vector3();
  let surucu = null; // GLB sürücü (aşağıda kurulur; kollariGuncelle her karede onu da günceller)
  const kollariGuncelle = () => {
    elKok.rotation.z = Math.max(-0.6, Math.min(0.6, direksiyon.rotation.z)); // eller en çok ~35°: kol görüşü kapatmaz
    dirKok.updateMatrix(); elKok.updateMatrix();
    for (let i = 0; i < 2; i++) {
      _bv.set(...bilekler[i]).applyMatrix4(elKok.matrix).applyMatrix4(dirKok.matrix); // manşet ucu, araç yerel
      const e = Math.abs(dirsekler[0].x - _bv.x) < Math.abs(dirsekler[1].x - _bv.x) ? dirsekler[0] : dirsekler[1];
      _dv.subVectors(_bv, e); const L = _dv.length() || 0.01;
      kollar[i].position.copy(e); kollar[i].quaternion.setFromUnitVectors(_yv, _dv.multiplyScalar(1 / L)); kollar[i].scale.set(1, L, 1);
    }
    surucu?.guncelle();
  };
  kollariGuncelle();

  // ---- 6) OTURAN SÜRÜCÜ + GİZLENEBİLİR KAFA ----
  // GLB karakter seçiliyse sürücü onun kopyası (glb-surucu.js); çizim seçiliyse eskisi gibi (gövde iç mekâna birleşir).
  // Seçim sonradan çizimden GLB'ye değişirse bu araç yeniden kurulana dek çizim sürücü kalır.
  // gövde her zaman ayrı ağ: kabin kamerasında gizlenir (dizler ve omuzlar görünmesin; yalnız ön kollar ve eller kalır)
  const glbVar = glbSurucuSecili();
  const { govde: surucuGovde, kafa } = surucuEkle(icAg, { ex, ey, ez, yTaban, icM, koltukRenk: OYUNCU.ceket, mobil, ayri: true });
  grup.add(kafa); korunan.add(kafa);
  if (surucuGovde) { grup.add(surucuGovde); korunan.add(surucuGovde); }
  if (glbVar) {
    surucu = glbSurucuKur({ grup, goz: [ex, ey, ez], yTaban, elKok, R, simit: direksiyon, cizimParcalari: [eller, ...kollar], cizimKafa: kafa, cizimGovde: surucuGovde, mobil });
    surucu.guncelle();
  }

  return {
    direksiyon,
    ibreler,
    kollariGuncelle,
    kabinGoz(v) {
      return v.set(ex, ey, ez).applyMatrix4(grup.matrixWorld);
    },
    icGorunum(acik) {
      const a = !!acik;
      if (surucu) surucu.icGorunum(a); else { kafa.visible = !a; if (surucuGovde) surucuGovde.visible = !a; }
      if (ibreIM) ibreIM.visible = a;
      cfg.icGorunum?.(a);
    },
  };
}
