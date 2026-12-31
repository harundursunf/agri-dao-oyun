// Bozkır bitki örtüsü: kameranın çevresinde dört tür: kuru ot öbeği, kısa sık yeşil çim yaması, kır çiçeği, geven yastığı.
// Kamera ~15 m kayınca türler sırayla (karede bir tür) yeniden dizilir; öbekler dünya ızgarasına bağlı (konuma bağlı sayı)
// olduğu için yerinde kalır; alan kenarında küçülerek kaybolur (sınır görünmez).
// Uydu örtüsüne göre (ESA WorldCover): çalılıkta sık, çayırda orta, kasaba içinde ve çıplakta seyrek; yol ve binaya girmez.
// Şantiyede (kazi.js) toprağın çim örtüsüne bakar: kazılan, dökülen, palet geçen yerde bitki kalkar.
// Yaprak normalleri yukarı bakar (arazi gibi aydınlanır, arka yüz kararmaz). Gölgesiz.
import { ILCE_MERKEZ, DOGU } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { otMesafe } from './ot-mesafe.js';

const H = (x, z, t) => { let h = Math.imul((Math.floor(x * 1.31) | 0) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul((Math.floor(z * 1.77) | 0) + t * 613, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
// Kar arttıkça kısa çim gömülür, uzun saplar saman rengine döner.
const yerKar = () => globalThis.__agridaHavaU?.kar.value ?? 0;
const KAR_GEVEN = new THREE.Color(3.4, 3.4, 6.4); // köşe renkleriyle (#6d6e45, #a9a477) çarpılınca kar beyazı
const smo = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// yeşil çim lekeleri (şantiye dışı): düşük frekanslı dalgalar, alanın ~%25'i
const yesilLeke = (x, z) => Math.sin(x * 0.043 + z * 0.017) * 0.5 + Math.sin(x * 0.013 - z * 0.051) * 0.5 + Math.sin(x * 0.17 + z * 0.13) * 0.22;

function rastgele(tohum) { let s = tohum >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function geometri(P, C, N = null) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  else g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  return g;
}
// eğik, sivri yaprak: dipte iki köşe, ortada kırılma, uçta sivri (3 üçgen)
function yaprak(P, C, r, x, z, boy, en, egim, yon, alt, orta, ust) {
  const ca = Math.cos(yon), sa = Math.sin(yon), px = -sa * en / 2, pz = ca * en / 2;
  const mx = x + ca * egim * 0.45, mz = z + sa * egim * 0.45, ux = x + ca * egim, uz = z + sa * egim, hb = boy * (0.55 + r() * 0.1);
  const v = [[x - px, 0, z - pz], [x + px, 0, z + pz], [mx + px * 0.6, hb, mz + pz * 0.6], [mx - px * 0.6, hb, mz - pz * 0.6], [ux, boy, uz]];
  const c = [alt, alt, orta, orta, ust];
  for (const [a, b, d] of [[0, 1, 2], [0, 2, 3], [3, 2, 4]]) for (const i of [a, b, d]) { P.push(...v[i]); C.push(c[i].r, c[i].g, c[i].b); }
}
function otObegi() { // kuru bozkır otu: 14 ince, dışa eğik yaprak
  const P = [], C = [], r = rastgele(11), alt = new THREE.Color('#4d4a22'), orta = new THREE.Color('#8f8448'), ust = new THREE.Color('#c9b979');
  for (let k = 0; k < 14; k++) { const a = r() * 6.283, d = r() * 0.12; yaprak(P, C, r, Math.cos(a) * d, Math.sin(a) * d, 0.35 + r() * 0.4, 0.035 + r() * 0.025, 0.12 + r() * 0.22, a + (r() - 0.5) * 0.6, alt, orta, ust); }
  return geometri(P, C);
}
function cimYamasi() { // kısa sık çim: 0,9 m'lik yamada 34 kısa yaprak
  const P = [], C = [], r = rastgele(23), alt = new THREE.Color('#2f3f16'), orta = new THREE.Color('#5d7a2c'), ust = new THREE.Color('#93a957');
  for (let k = 0; k < 34; k++) { const x = (r() - 0.5) * 0.9, z = (r() - 0.5) * 0.9; yaprak(P, C, r, x, z, 0.09 + r() * 0.13, 0.03 + r() * 0.02, 0.02 + r() * 0.06, r() * 6.283, alt, orta, ust); }
  return geometri(P, C);
}
// Uzaktan tek tek yapraklar yerine birkaç sapı birden temsil eden geniş üçgenler.
function uzakCim(adet, cap, en) {
  const p = [], c = [], r = rastgele(23);
  const dip = new THREE.Color('#38501e'), uc = new THREE.Color('#89a250');
  for (let i = 0; i < adet; i++) {
    const a = i * 2.4, x = (r() - .5) * cap, z = (r() - .5) * cap;
    const dx = Math.cos(a) * en, dz = Math.sin(a) * en;
    p.push(x-dx, 0, z-dz, x+dx, 0, z+dz, x+dz*.4, .16 + r()*.14, z-dx*.4);
    c.push(...dip, ...dip, ...uc);
  }
  return geometri(p, c);
}
function cicekObegi() { // kır çiçeği: yeşil saplar + beyaz taç (örnek rengiyle sarı / mor / beyaz olur)
  const P = [], C = [], r = rastgele(37), sap = new THREE.Color('#3f5a1f'), sapU = new THREE.Color('#6f8b3a'), tac = new THREE.Color('#ffffff');
  for (let k = 0; k < 5; k++) {
    const x = (r() - 0.5) * 0.35, z = (r() - 0.5) * 0.35, boy = 0.16 + r() * 0.14, a = r() * 6.283;
    yaprak(P, C, r, x, z, boy, 0.018, 0.02, a, sap, sapU, sapU);
    for (let t = 0; t < 4; t++) { // 4 taç yaprağı, yatay
      const b = a + t * 1.571, cx = x + Math.cos(b) * 0.028, cz = z + Math.sin(b) * 0.028, ex = -Math.sin(b) * 0.02, ez = Math.cos(b) * 0.02;
      for (const q of [[x, boy, z], [cx + ex, boy + 0.006, cz + ez], [cx - ex, boy + 0.006, cz - ez]]) { P.push(...q); C.push(tac.r, tac.g, tac.b); }
    }
  }
  return geometri(P, C);
}
// geven (Astragalus): alçak, dikenli yastık. Eskisi pürüzsüz bir yarım küreydi, yeşil topak gibi duruyordu; şimdi içi koyu, üstü her yana bakan ince dikenli (124 üçgen).
function gevenYastigi() {
  const r = rastgele(51), P = [], C = [], N = [], ic = new THREE.Color('#3d3a26'), ust = new THREE.Color('#77744f'), dip = [new THREE.Color('#6b6a46'), new THREE.Color('#7f7a54'), new THREE.Color('#5d5f3e')], uc = [new THREE.Color('#a39d74'), new THREE.Color('#b8ab82'), new THREE.Color('#8f9068')];
  const koy = (v, c) => { const b = Math.hypot(v[0], v[1] + 0.35, v[2]) || 1; P.push(...v); N.push(v[0] / b, (v[1] + 0.35) / b, v[2] / b); C.push(c.r, c.g, c.b); };
  const cevre = Array.from({ length: 8 }, () => 0.8 + r() * 0.4), nokta = (k, e) => { const a = (k % 8) * 0.785 + e * 0.3, q = cevre[k % 8]; return e ? [Math.cos(a) * 0.25 * q, 0.15 * (0.85 + q * 0.15), Math.sin(a) * 0.25 * q] : [Math.cos(a) * 0.38 * q, -0.05, Math.sin(a) * 0.38 * q]; };
  for (let k = 0; k < 8; k++) { // iç kubbe: 24 üçgen
    const a = nokta(k, 0), b = nokta(k + 1, 0), c = nokta(k, 1), d = nokta(k + 1, 1);
    for (const [q, w] of [[a, ic], [c, ust], [b, ic], [b, ic], [c, ust], [d, ust], [c, ust], [[0, 0.21, 0], ust], [d, ust]]) koy(q, w);
  }
  for (let k = 0; k < 100; k++) { // dikenler: yarım küreye eşit dağılır; yönü, boyu ve tonu dağınık (düzenli dizilince kaktüse benziyordu)
    const y = 0.03 + 0.95 * ((k + r()) / 100), a = k * 2.39996 + (r() - 0.5) * 0.5, q = Math.sqrt(1 - y * y) * cevre[Math.floor((((a % 6.283) + 6.283) % 6.283) / 0.786) % 8], x = Math.cos(a) * q, z = Math.sin(a) * q;
    const boy = 0.04 + r() * 0.06, en = 0.011 + r() * 0.011, c = r() * 6.283, tx = Math.cos(c) * en, tz = Math.sin(c) * en, bx = x * 0.34, by = y * 0.195 - 0.012, bz = z * 0.34, w = k % 3;
    koy([bx - tx, by, bz - tz], dip[w]); koy([bx + tx, by, bz + tz], dip[w]); koy([bx + x * boy + (r() - 0.5) * 0.05, by + (0.45 + y * 0.6) * boy, bz + z * boy + (r() - 0.5) * 0.05], uc[(k * 7) % 3]);
  }
  return geometri(P, C, N);
}

// Uzakta ince yapraklar yerine geniş, çapraz duran birkaç sap.
function uzakOt(adet) {
  const p = [], c = [];
  for (let i = 0; i < adet; i++) {
    const a = i * 2.4, x = Math.cos(a), z = Math.sin(a);
    p.push(-z*.19, 0, x*.19, z*.19, 0, -x*.19, x*.42, .48 + .09*(i%3), z*.42);
    c.push(.09,.07,.022, .12,.105,.04, .52,.42,.17);
  }
  return geometri(p,c);
}

export function bitkiKur(iz, zemin, malzeme, { dizin = null, yd = null, merkez = ILCE_MERKEZ, kazi = null, bos = [] } = {}) {
  // bos: [[x, z, r], ...] bitki konmayan daireler (ör. Meteor Çukuru: zemin.y çukuru bilmez, ot havada kalmasın)
  const grup = new THREE.Group();
  grup.name = 'bitki';
  // tür: geometri, ızgara adımı (m), yarıçap (m), yerleşim olasılığı ve boyu (null → yok)
  const turler = [
    { ad: 'ot', geo: otObegi(), adim: 2.3, yaricap: 90, yerlesim: otYerlesim },
    { ad: 'cim', geo: cimYamasi(), adim: 0.85, yaricap: 55, yerlesim: cimYerlesim },
    { ad: 'cicek', geo: cicekObegi(), adim: 2.6, yaricap: 45, yerlesim: cicekYerlesim },
    { ad: 'geven', geo: gevenYastigi(), adim: 3.4, yaricap: 80, yerlesim: gevenYerlesim },
    { ad: 'uzak', geo: uzakOt(5), adim: 4.6, yaricap: 205, bas: 90, yerlesim: otYerlesim },
    { ad: 'ufuk', geo: uzakOt(3), adim: 10, yaricap: 400, bas: 205, yerlesim: otYerlesim },
    { ad: 'cim_orta', geo: uzakCim(12, 1.5, .14), adim: 2, yaricap: 105, yerlesim: cimYerlesim },
    { ad: 'cim_uzak', geo: uzakCim(6, 2.8, .38), adim: 4.8, yaricap: 235, yerlesim: cimYerlesim },
  ];
  const CICEK = ['#f2d43c', '#f5f1e4', '#a77bd1', '#e9e36a', '#d9d4f2'].map((h) => new THREE.Color(h));
  // Önce ucuz örtü hesabı, yol ve bina sorguları yalnız seçilen adaylarda yapılır.
  function yer(x, z) {
    let sinif = 30;
    if (iz.icinde(x, z)) { const i = Math.round((x - iz.x0) / iz.dx), j = Math.round((z - iz.z0) / iz.dz); sinif = iz.ortu ? iz.ortu[j * iz.nx + i] : 30; }
    else {
      if (zemin.y(x, z) > 3000) return null; // dağda yüksekte bitki yok
      const g = zemin.izgara?.(x, z); // köy karosu ya da kaba arazi: kendi örtü sınıfı
      if (g?.ortu) { const i = Math.min(g.nx - 1, Math.max(0, Math.round((x - g.x0) / g.dx))), j = Math.min(g.nz - 1, Math.max(0, Math.round((z - g.z0) / g.dz))); sinif = g.ortu[j * g.nx + i] || 30; }
    }
    for (const [bx, bz, br] of bos) if (Math.hypot(x - bx, z - bz) < br) return null;
    const kuru = DOGU && x > -1800 && x < 640 && z > -1120 && z < 560; // saray yokuşunun yamacı yazın sarı kuru ot (araç içi video)
    const cim = kazi ? kazi.cimAt(x, z) : -1; // şantiye içinde örtü (0..1), dışında -1
    const kasaba = Math.hypot(x - merkez[0], z - merkez[1]) < 1500;
    return { sinif, cim, kasaba, yesil: cim >= 0 ? cim * smo(-0.1, 0.4, yesilLeke(x * 0.9 + 40, z * 0.9)) : (kuru ? 0.04 : 1) * smo(0.25, 0.55, yesilLeke(x, z)) * (sinif === 30 || sinif === 40 || sinif === 90 ? 1 : sinif === 20 ? 0.5 : 0) };
  }
  function otYerlesim(x, z, y) {
    if (y.cim >= 0) return y.cim > 0.12 ? { p: 0.45 * y.cim * (1 - y.yesil), s: 0.9 } : null;
    const p = y.sinif === 20 ? 0.8 : y.sinif === 30 ? (y.kasaba ? 0.18 : 0.6) : y.sinif === 40 ? 0.35 : y.sinif === 60 ? 0.12 : 0;
    return { p: p * (1 - y.yesil * 0.8), s: y.sinif === 20 ? 1.25 : 0.9 };
  }
  function cimYerlesim(x, z, y) { return y.yesil > 0.05 ? { p: Math.min(1, y.yesil * 1.6) * (y.kasaba && y.cim < 0 ? 0.4 : 1), s: 1 } : null; }
  function cicekYerlesim(x, z, y) { return y.yesil > 0.3 ? { p: 0.22 * y.yesil, s: 1 } : null; }
  function gevenYerlesim(x, z, y) {
    if (y.cim >= 0) return y.cim > 0.15 ? { p: 0.25 * y.cim * (1 - y.yesil), s: 1 } : null;
    const p = y.kasaba ? 0.04 : y.sinif === 20 ? 0.35 : y.sinif === 30 ? 0.22 : y.sinif === 60 ? 0.18 : 0;
    return { p: p * (1 - y.yesil), s: 1 };
  }

  const o = new THREE.Object3D(), c = new THREE.Color();
  for (const T of turler) {
    const n = Math.ceil(((T.yaricap + 18) * 2) / T.adim) + 1, EN = n * n;
    const m = new THREE.InstancedMesh(T.geo, malzeme('agac', { vertexColors: true, side: THREE.DoubleSide }), EN); // üslubun malzemesi (gökten ortam ışığı alır)
    Object.assign(m, { castShadow: false, receiveShadow: true, name: 'bitki_' + T.ad, frustumCulled: false });
    m.material.userData.outlineParameters = { visible: false };
    T.mesafe = otMesafe(m.material, T.yaricap, T.bas, T.yerlesim === cimYerlesim);
    for (let k = 0; k < EN; k++) m.setColorAt(k, c.setRGB(1, 1, 1)); // örnek rengi tamponu baştan: ilk derleme örnek rengiyle olsun
    m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.count = 0;
    T.m = m;
    grup.add(m);
  }
  function diz(T, kx, kz) {
    const { m, adim } = T, ti = turler.indexOf(T), kar = yerKar();
    const yaricap = T.son + pay, n = Math.ceil(2 * yaricap / adim) + 1;
    let say = 0;
    const cim = T.yerlesim === cimYerlesim, kiragi = smo(.02, .34, kar);
    if (cim) kisTonu.setRGB(1 + kiragi, 1 - kiragi * .24, 1 - kiragi * .12).multiplyScalar(1 + kiragi * .25);
    if (kar > 0.3 && T.ad === 'cicek') { m.count = 0; return; }
    const gx0 = Math.floor((kx - yaricap) / adim), gz0 = Math.floor((kz - yaricap) / adim);
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const gx = gx0 + a, gz = gz0 + b, x = (gx + H(gx, gz, 1 + ti * 10)) * adim, z = (gz + H(gz, gx, 2 + ti * 10)) * adim;
      const uz = Math.hypot(x - kx, z - kz);
      if (uz > yaricap || uz < T.giris * .56 - pay) continue;
      const sans = H(x, z, 3 + ti * 10);
      if (T.yerlesim === otYerlesim && sans > .8) continue;
      const y = yer(x, z);
      if (!y) continue;
      const yr = T.yerlesim(x, z, y);
      if (!yr || sans > yr.p) continue;
      if (dizin?.icinde(x, z) || (yd && yd.mesafe(x, z) < 2.2) || zemin.bitkiYok?.(x, z)) continue;
      // Aynı örtü ve mesafe katmanları kışın da sürer. Her öbek kendi eşiğinde gömülür.
      const esik = cim && kar > 0 ? H(x, z, 107) * 1.12 : 0;
      const gomulme = cim && kar > 0 ? smo(esik, esik + .22, kar) : 0;
      const s = yr.s * (0.6 + H(x, z, 4 + ti * 10) * 0.8) * (1 - gomulme);
      if (s < 0.05) continue;
      o.position.set(x, zemin.y(x, z) - 0.03, z); o.rotation.set(0, H(z, x, 5 + ti * 10) * 6.28, 0);
      const en = s * (T.ad === 'ufuk' ? 3 : T.bas ? 1.45 : 1);
      o.scale.set(en, s * (0.75 + H(x, z, 6 + ti * 10) * 0.5) * (1 - kar * (T.yerlesim === otYerlesim ? 0.4 : 0.6)), en); // karda gömülü
      o.updateMatrix(); m.setMatrixAt(say, o.matrix);
      const v = H(z, x, 8 + ti * 10);
      if (T.ad === 'cicek') c.copy(CICEK[Math.floor(H(x, z, 9) * CICEK.length)]);
      else if (T.yerlesim === otYerlesim) c.setHSL(0.12 + H(x, z, 7) * 0.05 * (1 - kar), 0.25 + kar * 0.12, 0.8 + v * 0.35 - kar * 0.12); // kuru sarıdan zeytine; karda saman
      else if (cim) c.setRGB(0.88 + v * 0.22, 0.92 + v * 0.18, 0.85 + v * 0.15).multiply(kisTonu);
      else c.setRGB(0.9 + v * 0.2, 0.92 + v * 0.16, 0.9 + v * 0.14).lerp(KAR_GEVEN, smo(0.1, 0.5, kar)); // karda geven yeşil leke gibi kalmasın
      m.setColorAt(say, c);
      say++;
    }
    m.count = say;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  // Görüş sınırının ötesinde pay bırak, yeni öbekler eklendiğinde hâlâ görünmez olsun.
  const kisTonu = new THREE.Color();
  let oran = 1, pay = 18;
  let sonX = Infinity, sonZ = Infinity, sonSurum = -1, sonKaziDiz = 0, sonKar = yerKar(), sonYer = 0;
  const bekleyen = [];
  turler[0].m.onBeforeRender = (r, s, kamera) => {
    const kx = kamera.position.x, kz = kamera.position.z, kar = yerKar();
    if (Math.abs(kar - sonKar) > 0.04) { sonKar = kar; sonX = Infinity; } // kar yağıp eriyince yeniden diz
    // köy yolları ya da bir köy sonradan yüklendi (koyler.js): oyuncu yerinden kıpırdamasa da otlar yoldan ve avludan kalkar
    const yy = zemin.bitkiDegisti; if (yy && yy.no !== sonYer) { sonYer = yy.no; if (Math.hypot(kx - yy.x, kz - yy.z) < yy.r + 300) sonX = Infinity; }
    if (Math.hypot(kx - sonX, kz - sonZ) >= pay * .7) { sonX = kx; sonZ = kz; for (const t of turler) if (!bekleyen.includes(t)) bekleyen.push(t); }
    else if (kazi && kazi.cimSurum !== sonSurum && !bekleyen.length && performance.now() - sonKaziDiz > (kazi.mobil ? 1200 : 350)
      && kx > kazi.x0 - 100 && kx < kazi.x1 + 100 && kz > kazi.z0 - 100 && kz < kazi.z1 + 100) {
      sonSurum = kazi.cimSurum; sonKaziDiz = performance.now(); bekleyen.push(...turler);
    }
    const T = bekleyen.shift();
    if (T) diz(T, kx, kz);
  };
  grup.diz = (kx, kz) => { sonX = kx; sonZ = kz; for (const T of turler) diz(T, kx, kz); };
  // düşük donanım: bitki alanını küçült (0..1); yoğunluk aynı kalır, uzak kenar daha yakında söner
  grup.oran = (o) => {
    oran = Math.max(.3, Math.min(1, o)); pay = Math.max(10, 18 * oran);
    let cimSon = 0;
    for (const T of turler) {
      // Sık çim ve çiçek tamponunu mevcut çizim bütçesinin içinde tut.
      T.son = T.yaricap * oran;
      if (T.ad === 'cim' || T.ad === 'cicek') T.son = Math.max(T.son * .7, T.son - pay);
      T.giris = (T.bas ?? 0) * oran;
      if (T.yerlesim === cimYerlesim) { T.giris = cimSon; cimSon = T.son; }
      T.mesafe(T.son, T.giris);
    }
    sonX = Infinity;
  };
  grup.oran(1);
  return grup;
}
