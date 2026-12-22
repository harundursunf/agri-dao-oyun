// Köy ağaçları: kavak ve söğüt (Ağrı ovasının köy ve dere boyu ağaçları; çam yok). Alfa kartlı, örnekli: köy başına tek çizim.
//  · Dallar kodla çizilir (resim dosyası yok): 2×2 hücreli atlas. Üst satır kış (yapraksız; kalın dalların üstünde kar, ince
//    dallarda kırağı), alt satır yaz (yapraklı). Sol sütun kavak (dik, sütun gibi taç), sağ sütun söğüt (kalın gövde, yayvan
//    taç, sarkan ince sürgünler; kışın sürgünler sarımsı).
//  · Ağaç: eksende kesişen üç dik kart + altı köşeli gövde (kabuk rengi atlasın köşesindeki yamadan). Birim ağaç örnekte
//    (en, boy, en) ölçeklenir; örnek niteliği aAgac = [tür (0 kavak, 1 söğüt), yalnız kış (1: yazın çizilmez)].
//  · Mevsim uniform'la seçilir (yerde kar varsa kış satırı); gölgelendirici yeniden derlenmez.
// Telefonda atlas 1024 (hücre 512), gölge yok; ağaç sayısını çağıran sınırlar.
import * as THREE from './lib/three.module.js';
// Hava değerini çizim anında oku. Tarayıcısız sahne denemelerinde stil modülü yüklenmez.

function rastgele(tohum) { let a = tohum >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Bir hücreye ağaç çiz. Çizim metre biriminde: x ∈ [−en/2, en/2], y ∈ [0, boy] (y yukarı); hücreye sığacak biçimde ölçeklenir,
// böylece kartta (en × boy) dal kalınlıkları her yönde aynı kalır.
function agacCiz(g, hx, hy, H, { tur, kis, en, boy, tohum }) {
  const r = rastgele(tohum), U0 = 0.04; // hücrenin sol %4'ü kabuk yaması (kart oradan başlar)
  g.save();
  g.beginPath(); g.rect(hx, hy, H, H); g.clip();
  // kabuk yaması (sol alt köşe): gövde silindiri buradan boyanır
  const kabuk = tur === 0 ? (kis ? '#6f6c66' : '#7b7669') : (kis ? '#4f463c' : '#5a4e40');
  g.fillStyle = kabuk; g.fillRect(hx, hy + H * 0.93, H * 0.036, H * 0.07);
  for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(${i % 2 ? '30,26,22' : '150,146,138'},0.35)`; g.fillRect(hx + r() * H * 0.034, hy + H * (0.93 + r() * 0.07), 1.5, H * 0.012); }
  // metre uzayı: x = 0 gövde ekseni, y yukarı
  const sx = (H * (1 - U0)) / en, sy = H / boy;
  g.translate(hx + H * U0 + (H * (1 - U0)) / 2, hy + H); g.scale(sx, -sy);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const dallar = []; // { x0, y0, x1, y1, cx, cy, w, ince }
  const dal = (x0, y0, aci, uz, w, der, sark = 0) => { // aci: düşeyden (rad, + sağa)
    const egri = (r() - 0.5) * (der === 0 ? 0.06 : 0.35) + sark; // ana gövde dik
    const x1 = x0 + Math.sin(aci + egri) * uz, y1 = y0 + Math.cos(aci + egri) * uz;
    const cx = x0 + Math.sin(aci) * uz * 0.55, cy = y0 + Math.cos(aci) * uz * 0.55;
    dallar.push({ x0, y0, x1, y1, cx, cy, w, der });
    return [x1, y1];
  };
  if (tur === 0) { // KAVAK: tepeye kadar ana gövde, gövdeye yakın dik çıkan dallar
    let x = 0, y = 0;
    const N = 9;
    for (let i = 0; i < N; i++) { const t = i / N; [x, y] = dal(x, y, (r() - 0.5) * 0.07, boy * 0.98 / N, 0.36 * (1 - t * 0.9) + 0.03, 0); }
    for (let yy = boy * 0.13; yy < boy * 0.97; yy += 0.24 + r() * 0.24) {
      const t = yy / boy, yan = r() < 0.5 ? -1 : 1;
      const prof = Math.sin(Math.PI * Math.min(1, (t - 0.08) / 0.92) ** 0.75);  // taç kesiti: ortada en geniş
      const uz = (0.45 + 2.1 * prof) * (0.75 + r() * 0.5), aci = yan * (0.24 + r() * 0.24 + 0.22 * (1 - t));
      const w = 0.035 + 0.075 * prof * (1 - t * 0.6);
      const [bx, by] = dal((r() - 0.5) * 0.08, yy, aci, uz * 0.55, w, 1);
      const [ux, uy] = dal(bx, by, aci * 0.55, uz * 0.5, w * 0.6, 2);
      const n = 2 + Math.floor(r() * 3);
      for (let q = 0; q < n; q++) { const s = r(); dal(bx + (ux - bx) * s, by + (uy - by) * s, aci * 0.5 + (r() - 0.5) * 0.7, 0.5 + r() * 0.9, 0.018 + r() * 0.012, 3); }
      for (let q = 0; q < 2; q++) dal(ux, uy, aci * 0.3 + (r() - 0.5) * 0.6, 0.4 + r() * 0.7, 0.016, 3);
    }
  } else { // SÖĞÜT: kısa kalın gövde, yayılan ana dallar, uçlardan sarkan ince uzun sürgünler
    const [gx, gy] = dal(0, 0, (r() - 0.5) * 0.1, boy * 0.26, 0.62, 0);
    const ana = 6;
    for (let i = 0; i < ana; i++) {
      const aci = -1.05 + (2.1 * i) / (ana - 1) + (r() - 0.5) * 0.2, uz = boy * (0.30 + r() * 0.12) * (1 - Math.abs(aci) * 0.12);
      const [ax, ay] = dal(gx + (r() - 0.5) * 0.2, gy - r() * 0.3, aci, uz * 0.6, 0.30 - Math.abs(aci) * 0.08, 1);
      const alt = [[ax, ay]];
      for (let q = 0; q < 3; q++) { const [bx, by] = dal(ax, ay, aci + (q - 1) * 0.55 + (r() - 0.5) * 0.3, uz * (0.45 + r() * 0.25), 0.11, 2); alt.push([bx, by]); const [cx2, cy2] = dal(bx, by, aci * 1.2 + (r() - 0.5) * 0.9, uz * 0.3, 0.05, 2); alt.push([cx2, cy2]); }
      for (const [px, py] of alt) { // sarkan sürgünler
        const n = 5 + Math.floor(r() * 5);
        for (let q = 0; q < n; q++) {
          const yon = px >= 0 ? 1 : -1, a0 = yon * (0.9 + r() * 1.0), uz2 = Math.min(py - boy * 0.07, 1.2 + r() * boy * 0.34);
          if (uz2 < 0.5) continue;
          const [mx, my] = dal(px + (r() - 0.5) * 0.5, py + (r() - 0.5) * 0.3, a0, uz2 * 0.3, 0.022, 3, yon * 0.5);
          dal(mx, my, Math.PI - yon * (0.02 + r() * 0.14), uz2 * 0.8, 0.017, 4);
        }
      }
    }
  }
  const ciz = (d, renk, w, kayX = 0, kayY = 0) => { g.strokeStyle = renk; g.lineWidth = w; g.beginPath(); g.moveTo(d.x0 + kayX, d.y0 + kayY); g.quadraticCurveTo(d.cx + kayX, d.cy + kayY, d.x1 + kayX, d.y1 + kayY); g.stroke(); };
  const pikselM = 1 / sy; // 1 piksel ≈ kaç metre (düşeyde)
  const enAz = pikselM * (H >= 1000 ? 2.6 : 2.0); // en ince dal da görünür kalsın (uzakta kaybolmasın)
  const dalRenk = tur === 0 ? ['#4b4944', '#57534c', '#625c53', '#6b655c'] : ['#3c342c', '#4a4034', '#6b5a36', kis ? '#9a8440' : '#6f6a3a', kis ? '#a89248' : '#77733c'];
  // yaz: önce arka yaprak kütlesi (koyu), sonra dallar, sonra ön yapraklar (açık)
  const yaprakNok = [];
  if (!kis) for (const d of dallar) if (d.der >= 2) { const n = tur === 0 ? (d.der === 3 ? 12 : 7) : (d.der === 4 ? 14 : 4); for (let q = 0; q < n; q++) { const s = r(); yaprakNok.push([d.x0 + (d.x1 - d.x0) * s + (r() - 0.5) * 0.32, d.y0 + (d.y1 - d.y0) * s + (r() - 0.5) * 0.32]); } }
  const yaprak = (renkler, boyut, oran) => {
    for (const [x, y] of yaprakNok) {
      if (r() > oran) continue;
      g.fillStyle = renkler[Math.floor(r() * renkler.length)];
      const a = r() * Math.PI, bx = boyut * (0.6 + r() * 0.8);
      g.beginPath(); g.ellipse(x + (r() - 0.5) * 0.2, y + (r() - 0.5) * 0.2, bx, bx * (tur === 0 ? 0.75 : 0.42), tur === 0 ? a : Math.PI / 2 + (r() - 0.5) * 0.5, 0, Math.PI * 2); g.fill();
    }
  };
  if (!kis) yaprak(tur === 0 ? ['#2c3f1c', '#34481f', '#283a1a'] : ['#3a4c22', '#42562a', '#35461f'], tur === 0 ? 0.19 : 0.20, 1);
  for (const d of dallar) ciz(d, dalRenk[Math.min(dalRenk.length - 1, d.der)], Math.max(enAz, d.w));
  if (!kis) { yaprak(tur === 0 ? ['#3f5727', '#48622c', '#506b31'] : ['#4e6430', '#587036', '#627a3c'], tur === 0 ? 0.15 : 0.16, 0.75); yaprak(tur === 0 ? ['#5f7b3a', '#6a8741'] : ['#70893f', '#7b9447'], 0.11, 0.28); }
  if (kis) { // kar: kalın dalların üst yanında (yatık dalda çok, dik dalda az); ince dallarda kırağı
    for (const d of dallar) {
      const yatik = Math.min(1, Math.abs(d.x1 - d.x0) / (Math.hypot(d.x1 - d.x0, d.y1 - d.y0) + 1e-6) * 1.4);
      if (d.w > 0.045) { if (r() < 0.25 + 0.75 * yatik) ciz(d, 'rgba(238,243,248,0.95)', Math.max(enAz, d.w * (0.30 + 0.45 * yatik)), -Math.sign(d.x1 - d.x0 || 1) * d.w * 0.16 * (1 - yatik), d.w * 0.30); }
      else if (r() < 0.46) ciz(d, `rgba(222,230,239,${0.5 + r() * 0.4})`, Math.max(enAz * 0.7, d.w * 0.7), 0, pikselM * 0.9);
    }
  }
  g.restore();
}

let ORTAK = null; // { malzeme, uKis, taban } (bütün köyler ortak)
function ortakKur(mobil) {
  if (ORTAK) return ORTAK;
  const S = mobil ? 1024 : 2048, H = S / 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  // üst satır (v ≥ 0,5) kış, alt satır yaz; sol kavak, sağ söğüt
  agacCiz(g, 0, 0, H, { tur: 0, kis: true, en: 3.9, boy: 15, tohum: 11 });
  agacCiz(g, H, 0, H, { tur: 1, kis: true, en: 9.6, boy: 8, tohum: 23 });
  agacCiz(g, 0, H, H, { tur: 0, kis: false, en: 3.9, boy: 15, tohum: 11 });
  agacCiz(g, H, H, H, { tur: 1, kis: false, en: 9.6, boy: 8, tohum: 23 });
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = mobil ? 2 : 8; tex.generateMipmaps = true;
  const uKis = { value: 1 };
  const m = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.28, side: THREE.DoubleSide });
  const kartUv = (s) => {
    s.uniforms.uKisAgac = uKis;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aAgac;\nuniform float uKisAgac;\nvarying float vKart;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vec2((aAgac.x + uv.x) * 0.5, uv.y * 0.5 + uKisAgac * 0.5);\nvKart = step(0.038, uv.x);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif (aAgac.y > 0.5 && uKisAgac < 0.5) transformed *= 0.0; // yalnız kışın çizilen ağaç (yazın yerinde eski kavak durur)');
  };
  m.onBeforeCompile = (s) => {
    kartUv(s);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vKart;')
      // kartların iki yüzü de aynı ışığı alsın: normal yukarıya çevrilir (taç yumuşak, düz ışıklı; arkası kararmaz)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nif (vKart > 0.5) normal = normalize(mix(normal * faceDirection, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, 0.8));');
  };
  m.customProgramCacheKey = () => 'agrida-koy-agac-v2';
  // Gölge geçişinde de aynı mevsimin ve türün saydam dal siluetini kullan.
  const derinlik = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: m.alphaTest, side: THREE.DoubleSide });
  derinlik.onBeforeCompile = kartUv;
  derinlik.customProgramCacheKey = () => 'agrida-agac-golge-v1';
  // birim ağaç: üç kart (x ∈ ±0,5, y ∈ 0..1) + gövde
  const P = [], N = [], U = [], I = [];
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI, c = Math.cos(a), sn = Math.sin(a), b = P.length / 3;
    P.push(-0.5 * c, 0, -0.5 * sn, 0.5 * c, 0, 0.5 * sn, 0.5 * c, 1, 0.5 * sn, -0.5 * c, 1, -0.5 * sn);
    for (let q = 0; q < 4; q++) N.push(-sn, 0.3, c);
    U.push(0.04, 0, 1, 0, 1, 1, 0.04, 1);
    I.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  const KS = 6, r0 = 0.052, r1 = 0.02, yG = 0.36;
  for (let i = 0; i <= KS; i++) {
    const a = (i / KS) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
    P.push(c * r0, 0, sn * r0, c * r1, yG, sn * r1); N.push(c, 0.1, sn, c, 0.1, sn);
    U.push(0.006 + 0.024 * (i / KS), 0.006, 0.006 + 0.024 * (i / KS), 0.06);
  }
  const b0 = 12;
  for (let i = 0; i < KS; i++) { const a = b0 + i * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const taban = { govdeBas: b0, P: new Float32Array(P), N: new Float32Array(N), U: new Float32Array(U), I };
  return (ORTAK = { malzeme: m, uKis, taban, derinlik });
}

// liste: [{ x, y, z, tur (0 kavak, 1 söğüt), boy (m), en (isteğe bağlı, m), yon (rad), kis (true: yalnız kışın) }] → InstancedMesh (tek çizim) ya da null
export function koyAgacKur(liste, { mobil = false, tacAlti = 0 } = {}) {
  if (!liste?.length || typeof document === 'undefined') return null;
  const o = ortakKur(mobil);
  const geo = new THREE.BufferGeometry();
  // Budanmış şehir ağacında tacı yukarı al, silindirin altını yerde tut.
  // Köylerin ve dere boyunun ortak konum tamponunu değiştirme.
  const konum = tacAlti ? o.taban.P.slice() : o.taban.P;
  if (tacAlti) {
    for (let i = 0; i < konum.length / 3; i++) {
      const y = i * 3 + 1;
      if (i < o.taban.govdeBas || konum[y] > 0)
        konum[y] = tacAlti + konum[y] * (1 - tacAlti);
    }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(konum, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(o.taban.N, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(o.taban.U, 2));
  geo.setIndex(o.taban.I);
  const ek = new Float32Array(liste.length * 2);
  const mesh = new THREE.InstancedMesh(geo, o.malzeme, liste.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), yUp = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), s = new THREE.Vector3();
  liste.forEach((a, i) => {
    const en = a.en ?? (a.tur === 0 ? a.boy * 0.26 : a.boy * 1.2);
    mesh.setMatrixAt(i, m4.compose(p.set(a.x, a.y - 0.12, a.z), q.setFromAxisAngle(yUp, a.yon ?? 0), s.set(en, a.boy, en)));
    ek[i * 2] = a.tur; ek[i * 2 + 1] = a.kis ? 1 : 0;
  });
  geo.setAttribute('aAgac', new THREE.InstancedBufferAttribute(ek, 2));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  mesh.name = 'koy_agac_kart'; mesh.castShadow = !mobil; mesh.receiveShadow = false;
  mesh.userData.agacKart = true;
  mesh.customDepthMaterial = o.derinlik;
  mesh.onBeforeShadow = mesh.onBeforeRender = () => { o.uKis.value = globalThis.__agridaHavaU?.kar.value > 0.35 ? 1 : 0; };
  return mesh;
}

// deneme / görüntü: atlas tuvali
export function koyAgacAtlasi(mobil = false) { return ortakKur(mobil).malzeme.map.image; }
