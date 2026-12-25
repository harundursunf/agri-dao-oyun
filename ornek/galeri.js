// Doğubayazıt Oto Galerisi ve Çarşı Taksi Durağı (kasabadaki meslek & araç satın alma mekânları).
// Sözleşme:
//   export const GALERI = { x, z, yon }
//   export const TAKSI_DURAGI = { x, z, yon }
//   export function galeriKur(ctx, sec?) → { grup, galeriGrup, taksiGrup, galeriKonum, taksiDuragiKonum, guncelle(dt, kamera), dispose(), bilgi }
// Performans: galeri + taksi durağı toplam ≤ 6 çizim (3 + 3), telefonda sade, 600 m dışında gizlenir.
// Yerleşim: bina (`d.dizin.icinde`) ve yol (`zemin.yolUstunde`) dışında doğrulanmış boş arsalar.

import { ilceYer } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { Ag, C } from './arac-ic.js';
import { aracModeliOlustur } from './araclar-modeller.js';
import { tabelaMesh } from './tabela.js';
import { aracKutusuOlc, sabitAracEkle } from './arac-engel.js'; // yaya sergi araçlarının içinden geçmesin

// Doğubayazıt ana caddesi kenarında doğrulanmış boş arsa (bina ve yol dışı; +Z yola bakar)
export const GALERI = ilceYer('galeri') ?? { x: -4013.9, z: -3394.0, yon: -1.611 };
// Çarşı yakınında kaldırım kenarında doğrulanmış taksi durağı konumu (+Z yola bakar)
export const TAKSI_DURAGI = ilceYer('taksiDuragi') ?? { x: -3925.2, z: -2794.2, yon: 0.911 };

// Bir araç modelinin (ic:false) tüm alt ağlarını tek köşe-renkli Ag içine birleştir (tek çizim!).
// Döner: aracın kendi eksenindeki taban kutusu (arac-engel.js; yaya çarpışması için).
function araciAgaEkle(hedefAg, tur, { x = 0, y = 0, z = 0, ry = 0, renk = null, mobil = true } = {}) {
  const m = aracModeliOlustur(tur, { ic: false, mobil, ...(renk ? { renk } : {}) });
  const kutu = aracKutusuOlc(m.grup); // grup henüz kimlik dönüşümünde: yerel kutu
  m.grup.position.set(x, y, z);
  m.grup.rotation.set(0, ry, 0);
  m.grup.updateMatrixWorld(true);

  const v = new THREE.Vector3(), nrm = new THREE.Vector3(), nm = new THREE.Matrix3();
  const matSet = new Set();
  m.grup.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    if (!g.attributes.normal) g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, col = g.attributes.color;
    const defC = o.material?.color ?? C('#9aa0a8');
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      nrm.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      hedefAg.P.push(v.x, v.y, v.z);
      hedefAg.N.push(nrm.x, nrm.y, nrm.z);
      if (col) hedefAg.C.push(col.getX(i), col.getY(i), col.getZ(i));
      else hedefAg.C.push(defC.r, defC.g, defC.b);
      hedefAg.U.push(0, 0);
    }
    if (g !== o.geometry) g.dispose();
    o.geometry.dispose();
    if (o.material) matSet.add(o.material);
  });
  for (const mt of matSet) mt.dispose();
  return kutu;
}

// Alanın bina veya yol üstünde olup olmadığını doğrula (gerekirse en yakın güvenli noktaya kaydır)
function konumDogrula(temel, hw, hd, dizin, zemin) {
  const bosMu = (cx, cz, yon) => {
    if (!dizin?.icinde && !zemin?.yolUstunde) return true;
    const fx = Math.sin(yon), fz = Math.cos(yon), rx = fz, rz = -fx;
    for (let u = -hw; u <= hw; u += Math.max(1.5, hw)) {
      for (let v = -hd; v <= hd; v += Math.max(1.5, hd)) {
        const px = cx + rx * u + fx * v, pz = cz + rz * u + fz * v;
        if (dizin?.icinde?.(px, pz)) return false;
        if (zemin?.yolUstunde?.(px, pz)) return false;
      }
    }
    return true;
  };
  if (bosMu(temel.x, temel.z, temel.yon)) return { ...temel };
  for (let r = 2; r <= 16; r += 2) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const nx = temel.x + Math.cos(a) * r, nz = temel.z + Math.sin(a) * r;
      if (bosMu(nx, nz, temel.yon)) return { x: nx, z: nz, yon: temel.yon };
    }
  }
  return { ...temel };
}

// Çevredeki 4 köşenin yüksekliğinden eğime oturan taban kotu
function tabanKotu(zemin, cx, cz, hw, hd, yon) {
  if (!zemin?.y) return 0;
  const fx = Math.sin(yon), fz = Math.cos(yon), rx = fz, rz = -fx;
  let yMax = zemin.y(cx, cz);
  for (const [u, v] of [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]]) {
    const y = zemin.y(cx + rx * u + fx * v, cz + rz * u + fz * v);
    if (Number.isFinite(y)) yMax = Math.max(yMax, y);
  }
  return Number.isFinite(yMax) ? yMax : 0;
}

// ---------------- 1) OTO GALERİ (3 çizim: yapı+flamalar, "OTO GALERİ" tabelası, 3–4 sergilenen araç) ----------------
function otoGaleriKur(konum, zemin, mobil, matYapi, matArac) {
  const g = new THREE.Group();
  g.name = 'oto_galeri';
  const y0 = tabanKotu(zemin, konum.x, konum.z, 7.5, 5.2, konum.yon);
  g.position.set(konum.x, y0, konum.z);
  g.rotation.y = konum.yon;

  const yapi = new Ag();
  const BETON = '#9b9890', ASFALT = '#464a52', BORDUR = '#c7c2b6', CIZGI = '#eceae2';
  const OFIS = '#ddd9cf', ANTRASIT = '#2b3038', KOYU = '#1d2128', CAM = '#3d586e', SARI = '#e8a82e';

  // Eğimde asla havada kalmayan dolgu platformu (-0.95..+0.06 m) + park cepleri
  yapi.kutu(-8.2, 8.2, -0.95, 0.05, -5.8, 5.8, BETON);
  yapi.kutu(-7.8, 7.8, 0.04, 0.075, -5.2, 5.2, ASFALT);
  // Ön giriş bordürü + 4 araç sergi çizgisi
  yapi.kutu(-8.2, -2.4, 0.05, 0.16, 5.45, 5.8, BORDUR);
  yapi.kutu(2.4, 8.2, 0.05, 0.16, 5.45, 5.8, BORDUR);
  for (const px of [-6.0, -2.2, 1.6, 5.4]) {
    yapi.kutu(px - 0.06, px + 0.06, 0.076, 0.088, 0.2, 4.6, CIZGI);
  }

  // Küçük galeri ofisi (arka-sol: x = -7.2..-2.2, z = -4.9..-1.7)
  yapi.kutu(-7.2, -2.2, 0.06, 2.95, -4.9, -1.7, OFIS);
  yapi.kutu(-7.4, -2.0, 2.86, 3.22, -5.1, -0.7, ANTRASIT); // modern saçak + alınlık
  yapi.kutu(-7.4, -2.0, 2.82, 2.88, -5.12, -0.68, SARI);    // sarı vurgu şeridi
  // Ofis ön vitrin camı ve kapısı
  yapi.kutu(-6.8, -3.7, 0.55, 2.45, -1.72, -1.64, CAM);
  yapi.kutu(-6.85, -3.65, 2.45, 2.52, -1.73, -1.62, KOYU);
  yapi.kutu(-6.85, -3.65, 0.50, 0.57, -1.73, -1.62, KOYU);
  yapi.kutu(-3.45, -2.45, 0.08, 2.25, -1.72, -1.64, '#2a333e'); // camlı giriş kapısı
  yapi.kutu(-3.32, -2.58, 0.95, 2.10, -1.70, -1.62, CAM);
  yapi.kutu(-2.60, -2.52, 1.05, 1.32, -1.65, -1.58, '#cfd4dc'); // kapı kolu
  // Saçak ön direkleri
  for (const dx of [-7.1, -2.3]) yapi.kutu(dx - 0.06, dx + 0.06, 0.06, 2.86, -0.92, -0.80, KOYU);

  // Açık alan çevre direkleri + renkli galeri flamaları (üçgen bayrak ipi)
  const direkler = [[-7.9, 5.3], [-7.9, -5.3], [0.0, -5.3], [7.9, -5.3], [7.9, 5.3]];
  for (const [dx, dz] of direkler) {
    yapi.boru([dx, 0.05, dz], [dx, 3.35, dz], 0.042, '#cfd3d8', 6);
  }
  // İki uzun bayrak direği (ön-sağ köşede göze çarpan dikey galeri flaması)
  yapi.boru([7.35, 0.05, 4.75], [7.35, 5.15, 4.75], 0.048, '#d6dae0', 6);
  yapi.boru([7.35, 5.10, 4.75], [8.05, 5.10, 4.75], 0.025, '#cfd4dc', 5);
  yapi.kutu(7.40, 8.02, 3.35, 5.08, 4.72, 4.78, '#c93326');
  yapi.kutu(7.40, 8.02, 4.10, 4.42, 4.71, 4.79, SARI);

  const flamaRenk = ['#d9382c', '#f2be24', '#2a6cb0', '#f2f0e8'];
  const flamaHat = (a, b, adet) => {
    yapi.boru([a[0], 3.20, a[1]], [b[0], 3.20, b[1]], 0.012, KOYU, 4);
    for (let i = 0; i < adet; i++) {
      const t0 = (i + 0.12) / adet, t1 = (i + 0.88) / adet, tm = (t0 + t1) * 0.5;
      const sark = Math.sin(tm * Math.PI) * 0.24;
      const p0 = [a[0] + (b[0] - a[0]) * t0, 3.19 - sark, a[1] + (b[1] - a[1]) * t0];
      const p1 = [a[0] + (b[0] - a[0]) * t1, 3.19 - sark, a[1] + (b[1] - a[1]) * t1];
      const pu = [a[0] + (b[0] - a[0]) * tm, 2.82 - sark, a[1] + (b[1] - a[1]) * tm];
      // Küçük üçgen flama (dortgen ile dejenere uç)
      yapi.dortgen(p0, p1, pu, pu, flamaRenk[i % flamaRenk.length], true);
    }
  };
  flamaHat([-7.9, 5.3], [-7.9, -5.3], mobil ? 8 : 14);
  flamaHat([-7.9, -5.3], [7.9, -5.3], mobil ? 12 : 20);
  flamaHat([7.9, -5.3], [7.9, 5.3], mobil ? 8 : 14);

  const yapiMesh = new THREE.Mesh(yapi.geometri(true, false), matYapi);
  yapiMesh.name = 'galeri_yapi';
  yapiMesh.castShadow = !mobil;
  yapiMesh.receiveShadow = true;
  g.add(yapiMesh);

  // 2) "OTO GALERİ" tabelası (ofis ön alınlığında, genel ad)
  const tab = typeof document !== 'undefined' ? tabelaMesh({
    yazi: 'OTO GALERİ',
    en: 4.8,
    boy: 0.72,
    renk: '#1c2a3e',
    yaziRenk: '#f6c84c',
    x: -4.7,
    y: 3.35,
    z: -0.68,
    nx: 0,
    nz: 1,
  }, 4) : null;
  if (tab) {
    tab.name = 'galeri_tabela';
    g.add(tab);
  }

  // 3) Sergilenen 3–4 araç (kendi modellerimiz, ic:false → tek birleşik Mesh = 1 çizim!)
  const sergiAg = new Ag();
  const sergiler = mobil
    ? [
        { tur: 'hatchback', x: -3.8, z: 2.3, ry: 0.24, renk: '#2b6396' },
        { tur: 'kamyonet',  x:  0.1, z: 2.0, ry: 0.14, renk: '#ebe7dc' },
        { tur: 'sedan',     x:  4.2, z: 2.3, ry: -0.22, renk: '#b82924' },
      ]
    : [
        { tur: 'hatchback', x: -4.4, z: 2.45, ry: 0.28, renk: '#2b6396' },
        { tur: 'sedan',     x: -0.6, z: 2.45, ry: 0.12, renk: '#b82924' },
        { tur: 'kamyonet',  x:  3.2, z: 2.55, ry: -0.14, renk: '#ebe7dc' },
        { tur: 'panelvan',  x:  4.9, z: -2.75, ry: -0.22, renk: '#e9e8e2' },
      ];
  for (const s of sergiler) {
    const kutu = araciAgaEkle(sergiAg, s.tur, { x: s.x, y: 0.075, z: s.z, ry: s.ry, renk: s.renk, mobil: true });
    sabitAracEkle(g, { x: s.x, z: s.z, yon: s.ry, kutu });
  }
  const aracMesh = new THREE.Mesh(sergiAg.geometri(true, false), matArac);
  aracMesh.name = 'galeri_araclar';
  aracMesh.castShadow = !mobil;
  aracMesh.receiveShadow = true;
  g.add(aracMesh);

  return { grup: g, cizim: tab ? 3 : 2, aracSayisi: sergiler.length };
}

// ---------------- 2) TAKSİ DURAĞI (3 çizim: sarı-siyah kulübe+bank, "TAKSİ" levhası, 2 sarı taksi) ----------------
function taksiDuragiKur(konum, zemin, mobil, matYapi, matArac) {
  const g = new THREE.Group();
  g.name = 'taksi_duragi';
  const y0 = tabanKotu(zemin, konum.x, konum.z, 5.2, 2.2, konum.yon);
  g.position.set(konum.x, y0, konum.z);
  g.rotation.y = konum.yon;

  const yapi = new Ag();
  const SARI = '#f0be1e', SIYAH = '#1e2126', GRI = '#8f9399', CAM = '#375064', AHSAP = '#7b5636', BETON = '#aba69c';

  // Kaldırım platformu (-0.75..+0.08 m)
  yapi.kutu(-5.4, 5.4, -0.75, 0.08, -2.2, 2.2, BETON);
  // Taksi durağı sarı-siyah kulübesi (sol-arka: x = -4.8..-2.2, z = -1.8..+0.2)
  yapi.kutu(-4.8, -2.2, 0.08, 1.02, -1.8, 0.2, SARI);
  yapi.kutu(-4.8, -2.2, 1.02, 2.24, -1.8, 0.2, '#e8e5dc');
  // Damalı sarı-siyah kuşak (ön ve yan yüzlerde)
  for (let i = 0; i < 8; i++) {
    const x0 = -4.8 + i * 0.325;
    yapi.kutu(x0, x0 + 0.325, 0.88, 1.04, 0.19, 0.23, (i & 1) ? SIYAH : SARI);
  }
  // Ön pencere ve yan kapı
  yapi.kutu(-4.5, -2.5, 1.12, 2.02, 0.17, 0.23, CAM);
  yapi.kutu(-4.54, -2.46, 2.02, 2.08, 0.16, 0.24, SIYAH);
  yapi.kutu(-2.22, -2.16, 0.10, 2.02, -1.30, -0.35, SIYAH);
  // Eğimli siyah-sarı çatı + levha ayağı
  yapi.kutu(-5.0, -2.0, 2.24, 2.48, -2.0, 0.55, SIYAH);
  yapi.kutu(-5.02, -1.98, 2.46, 2.54, -2.02, 0.57, SARI);

  // Yolcu bekleme bankı (kulübenin hemen yanında, x = -1.7..-0.1)
  yapi.kutu(-1.7, -0.1, 0.48, 0.54, -1.35, -0.88, AHSAP);
  yapi.kutu(-1.7, -0.1, 0.56, 0.92, -1.42, -1.34, AHSAP);
  for (const bx of [-1.58, -0.22]) {
    yapi.kutu(bx - 0.04, bx + 0.04, 0.08, 0.52, -1.36, -0.92, SIYAH);
  }
  // Park çizgileri
  yapi.kutu(-0.1, 0.02, 0.082, 0.092, -1.6, 1.8, SARI);
  yapi.kutu(5.1, 5.22, 0.082, 0.092, -1.6, 1.8, SARI);
  // Durak direği + üstünde sarı-siyah taksi durağı "T" işaret levhası
  yapi.boru([-4.95, 0.08, 1.45], [-4.95, 2.38, 1.45], 0.038, GRI, 6);
  yapi.kutu(-5.24, -4.66, 2.34, 2.92, 1.41, 1.49, SIYAH);
  yapi.kutu(-5.20, -4.70, 2.38, 2.88, 1.40, 1.50, SARI);
  yapi.kutu(-5.10, -4.80, 2.72, 2.80, 1.39, 1.51, SIYAH); // "T" yatay üst kol
  yapi.kutu(-4.99, -4.91, 2.46, 2.74, 1.39, 1.51, SIYAH); // "T" dikey gövde

  const yapiMesh = new THREE.Mesh(yapi.geometri(true, false), matYapi);
  yapiMesh.name = 'taksi_yapi';
  yapiMesh.castShadow = !mobil;
  yapiMesh.receiveShadow = true;
  g.add(yapiMesh);

  // 2) "TAKSİ" sarı-siyah levhası (kulübe çatısında)
  const tab = typeof document !== 'undefined' ? tabelaMesh({
    yazi: 'TAKSİ',
    en: 2.3,
    boy: 0.58,
    renk: '#f2be1a',
    yaziRenk: '#14161a',
    x: -3.5,
    y: 2.86,
    z: 0.56,
    nx: 0,
    nz: 1,
  }, 4) : null;
  if (tab) {
    tab.name = 'taksi_tabela';
    g.add(tab);
  }

  // 3) Park etmiş 2 sarı taksi (tek birleşik Mesh = 1 çizim!)
  const taksiAg = new Ag();
  const parklar = [
    { x: 1.25, z: 0.15, ry: 0.04 },
    { x: 3.75, z: 0.15, ry: -0.05 },
  ];
  for (const p of parklar) {
    const kutu = araciAgaEkle(taksiAg, 'taksi', { x: p.x, y: 0.08, z: p.z, ry: p.ry, renk: '#f2be1a', mobil: true });
    sabitAracEkle(g, { x: p.x, z: p.z, yon: p.ry, kutu });
  }
  const aracMesh = new THREE.Mesh(taksiAg.geometri(true, false), matArac);
  aracMesh.name = 'taksi_araclar';
  aracMesh.castShadow = !mobil;
  aracMesh.receiveShadow = true;
  g.add(aracMesh);

  return { grup: g, cizim: tab ? 3 : 2, aracSayisi: parklar.length };
}

// ---------------- Ana kurucu ----------------
export function galeriKur(ctx = {}, sec = {}) {
  const sahne = sec.sahne ?? ctx?.sahne ?? null;
  const zemin = sec.zemin ?? ctx?.zemin ?? ctx?.d?.zemin ?? null;
  const dizin = sec.dizin ?? ctx?.d?.dizin ?? null;
  const mobil = !!(sec.mobil ?? ctx?.mobil);

  const galeriKonum = konumDogrula(sec.galeri ?? GALERI, 8.2, 5.8, dizin, zemin);
  const taksiDuragiKonum = konumDogrula(sec.taksiDuragi ?? TAKSI_DURAGI, 5.4, 2.2, dizin, zemin);

  const matYapi = mobil
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0.06 });
  const matArac = mobil
    ? new THREE.MeshLambertMaterial({ vertexColors: true })
    : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.14 });

  const grup = new THREE.Group();
  grup.name = 'oto_galeri_ve_taksi';

  const gSon = otoGaleriKur(galeriKonum, zemin, mobil, matYapi, matArac);
  const tSon = taksiDuragiKur(taksiDuragiKonum, zemin, mobil, matYapi, matArac);
  grup.add(gSon.grup, tSon.grup);
  if (sahne) sahne.add(grup);

  // "F · Galeriye gir" etkileşimi (garajı satın alma / galeri kipinde açar)
  let etkId = null;
  if (ctx?.etkilesim?.ekle) {
    etkId = ctx.etkilesim.ekle({
      id: 'oto-galeri',
      x: galeriKonum.x,
      z: galeriKonum.z,
      r: 13,
      yazi: 'F · Galeriye gir',
      kosul: (c) => {
        const grj = sec.garaj ?? c?.garaj ?? ctx?.garaj;
        if (grj?.acikMi?.()) return false;
        const k = c?.kip?.aktifAd;
        return !k || k === 'yaya' || k === 'arac';
      },
      eylem: (c) => {
        const grj = sec.garaj ?? c?.garaj ?? ctx?.garaj;
        grj?.ac?.({ kip: 'galeri' });
      },
    });
  }

  // 600 m dışında gizleme (her iki mekân ayrı ayrı ve üst grup birlikte)
  function guncelle(dt, kamera) {
    const pos = kamera?.position ?? kamera;
    if (!pos || !Number.isFinite(pos.x)) return;
    const dG = Math.hypot(pos.x - galeriKonum.x, pos.z - galeriKonum.z);
    const dT = Math.hypot(pos.x - taksiDuragiKonum.x, pos.z - taksiDuragiKonum.z);
    gSon.grup.visible = dG <= 600;
    tSon.grup.visible = dT <= 600;
    grup.visible = gSon.grup.visible || tSon.grup.visible;
  }

  function dispose() {
    if (grup.parent) grup.parent.remove(grup);
    if (etkId && ctx?.etkilesim?.sil) ctx.etkilesim.sil(etkId);
    grup.traverse((o) => {
      if (o.isMesh) {
        o.geometry?.dispose();
        if (o.material && o.material !== matYapi && o.material !== matArac) o.material.dispose();
      }
    });
    matYapi.dispose();
    matArac.dispose();
  }

  const bilgi = {
    cizim: gSon.cizim + tSon.cizim,
    galeriCizim: gSon.cizim,
    taksiCizim: tSon.cizim,
    galeriArac: gSon.aracSayisi,
    taksiArac: tSon.aracSayisi,
    galeriKonum,
    taksiDuragiKonum,
  };
  grup.userData.bilgi = bilgi;

  return {
    grup,
    galeriGrup: gSon.grup,
    taksiGrup: tSon.grup,
    galeriKonum,
    taksiDuragiKonum,
    guncelle,
    dispose,
    bilgi,
  };
}
