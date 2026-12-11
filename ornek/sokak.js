// Çarşı sokak donatısı (v1, kodla): kaldırım + bordür, aydınlatma direkleri,
// yaya çarşısı döşeme deseni, bank, saksı/ağaççık ve bariyer babaları. DOM yok.
import * as THREE from './lib/three.module.js';

const YOL_PAY = { ana: 0.5, ara: 0.46, sokak: 0.42, servis: 0.4, toprak: 0.36, tas: 0.44, yaya: 0.48 };

function yenidenOrnekle(p, adim) {
  const r = [[p[0], p[1], 0]];
  let s = 0;
  for (let i = 2; i < p.length; i += 2) {
    const ax = p[i - 2], az = p[i - 1], bx = p[i], bz = p[i + 1], L = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(L / adim));
    for (let k = 1; k <= n; k++) r.push([ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n, s + (L * k) / n]);
    s += L;
  }
  return r;
}

class Ag {
  constructor() { this.p = []; this.c = []; this.u = []; this.i = []; this.n = 0; }
  nokta(x, y, z, c, u = 0, v = 0) { this.p.push(x, y, z); this.c.push(c.r, c.g, c.b); this.u.push(u, v); return this.n++; }
  dortgen(a, b, c, d, col) {
    const i0 = this.nokta(a[0], a[1], a[2], col);
    const i1 = this.nokta(b[0], b[1], b[2], col);
    const i2 = this.nokta(c[0], c[1], c[2], col);
    const i3 = this.nokta(d[0], d[1], d[2], col);
    this.i.push(i0, i1, i2, i0, i2, i3);
  }
  // normali dışa/yukarı bakan dörtgen
  yonluDortgen(a, b, c, d, dx, dy, dz, col) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * dx + ny * dy + nz * dz >= 0) this.dortgen(a, b, c, d, col);
    else this.dortgen(a, d, c, b, col);
  }
  geometri() {
    if (!this.n) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.n > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

// Çok parçalı düşük üçgenli geometrileri tek köşe-renkli BufferGeometry'de birleştirir (InstancedMesh için)
function parcalariBirlestir(parcalar) {
  const P = [], N = [], C = [], U = [];
  for (const [ham, renkHex] of parcalar) {
    const g = ham.index ? ham.toNonIndexed() : ham;
    g.computeVertexNormals();
    const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
    const col = renkHex instanceof THREE.Color ? renkHex : new THREE.Color(renkHex);
    for (let i = 0; i < pos.count; i++) {
      P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
      C.push(col.r, col.g, col.b);
      U.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
    }
    if (g !== ham) g.dispose();
    ham.dispose();
  }
  const birlesik = new THREE.BufferGeometry();
  birlesik.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  birlesik.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  birlesik.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  birlesik.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  birlesik.computeBoundingSphere();
  return birlesik;
}

// Aydınlatma direği: +Z kol yönü (yola doğru bakar), ~68 üçgen
function direkGeometrisi() {
  return parcalariBirlestir([
    [new THREE.CylinderGeometry(0.12, 0.16, 0.65, 6).translate(0, 0.325, 0), '#35383c'],
    [new THREE.CylinderGeometry(0.055, 0.095, 5.7, 6).translate(0, 3.5, 0), '#3f444a'],
    [new THREE.BoxGeometry(0.08, 0.08, 1.35).translate(0, 6.28, 0.62), '#3f444a'],
    [new THREE.BoxGeometry(0.28, 0.11, 0.52).translate(0, 6.24, 1.24), '#2c3035'],
    [new THREE.BoxGeometry(0.22, 0.04, 0.44).translate(0, 6.17, 1.24), '#fff1c4'],
  ]);
}

// Bank: +Z oturma/bakış yönü (yaya yolunun ortasına bakar), ~48 üçgen
function bankGeometrisi() {
  return parcalariBirlestir([
    [new THREE.BoxGeometry(0.08, 0.46, 0.46).translate(-0.74, 0.23, 0), '#33363a'],
    [new THREE.BoxGeometry(0.08, 0.46, 0.46).translate(0.74, 0.23, 0), '#33363a'],
    [new THREE.BoxGeometry(1.72, 0.07, 0.46).translate(0, 0.46, 0.02), '#9c6e44'],
    [new THREE.BoxGeometry(1.72, 0.34, 0.06).rotateX(-0.18).translate(0, 0.72, -0.2), '#8f6239'],
  ]);
}

// Saksı / ağaççık: kare taş saksı + küçük ağaç/çalı, ~76 üçgen
function saksiGeometrisi(PALET) {
  const tac = PALET?.kavakTac ? PALET.kavakTac.clone() : new THREE.Color('#6f8a3c');
  const govde = PALET?.kavakGovde ? PALET.kavakGovde.clone() : new THREE.Color('#6b5240');
  return parcalariBirlestir([
    [new THREE.BoxGeometry(0.92, 0.62, 0.92).translate(0, 0.31, 0), '#aba296'],
    [new THREE.BoxGeometry(0.78, 0.06, 0.78).translate(0, 0.61, 0), '#584434'],
    [new THREE.CylinderGeometry(0.06, 0.09, 0.85, 5).translate(0, 0.98, 0), govde],
    [new THREE.IcosahedronGeometry(0.68, 0).scale(0.9, 1.25, 0.9).translate(0, 1.9, 0), tac],
  ]);
}

// Bariyer babası (bollard): ~32 üçgen
function babaGeometrisi() {
  return parcalariBirlestir([
    [new THREE.CylinderGeometry(0.11, 0.12, 0.72, 8).translate(0, 0.36, 0), '#34373c'],
    [new THREE.CylinderGeometry(0.112, 0.112, 0.1, 8).translate(0, 0.76, 0), '#e5c465'],
    [new THREE.CylinderGeometry(0.08, 0.11, 0.08, 8).translate(0, 0.85, 0), '#34373c'],
  ]);
}

function instancedKur(geometri, malzeme, konumlar, ad) {
  if (!konumlar.length) { geometri.dispose(); return null; }
  const m = new THREE.InstancedMesh(geometri, malzeme, konumlar.length);
  m.name = ad;
  const o = new THREE.Object3D();
  konumlar.forEach(([x, y, z, rotY, olcek = 1], i) => {
    o.position.set(x, y, z);
    o.rotation.set(0, rotY, 0);
    o.scale.setScalar(olcek);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.castShadow = true;
  m.receiveShadow = true;
  m.computeBoundingSphere();
  return m;
}

export function sokakKur(sehir, zemin, bolgeler, malzeme, PALET, dizin = null) {
  const grup = new THREE.Group();
  grup.name = 'sokak';
  const kutu = bolgeler?.carsi?.kutu;
  if (!Array.isArray(kutu) || kutu.length !== 4 || !sehir?.yollar?.length) return grup;

  const [bx0, bz0, bx1, bz1] = kutu;
  const icindeKutu = (x, z) => x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1;
  const binaIcinde = (x, z) => !!dizin?.icinde?.(x, z);

  // Kaldırım ve yaya döşeme renkleri (nötr taş/beton tonları)
  const kaldirimUst = new THREE.Color('#c6c0b4');
  const bordurRenk = new THREE.Color('#dedad0');
  const disKenarRenk = new THREE.Color('#9f998e');
  const yayaAcik = new THREE.Color('#d6cfc0');
  const yayaKoyu = new THREE.Color('#b0a899');
  const yayaKenar = new THREE.Color('#7f7972');

  const kaldirimAg = new Ag();
  const yayaAg = new Ag();
  const direkYer = [];
  const bankYer = [];
  const saksiYer = [];
  const babaYer = [];

  // Kavşaklarda direk yığılmasını önlemek için basit 14 m kova
  const direkKova = new Map();
  const direkYakinMi = (x, z, r = 13) => {
    const gx = Math.floor(x / 16), gz = Math.floor(z / 16);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const [px, pz] of direkKova.get(`${gx + dx},${gz + dz}`) ?? []) {
        if (Math.hypot(px - x, pz - z) < r) return true;
      }
    }
    return false;
  };
  const direkKaydet = (x, z) => {
    const k = `${Math.floor(x / 16)},${Math.floor(z / 16)}`;
    if (!direkKova.has(k)) direkKova.set(k, []);
    direkKova.get(k).push([x, z]);
  };

  for (const y of sehir.yollar) {
    if (!y.p || y.p.length < 4 || y.s === 'toprak' || y.k) continue;
    // Hızlı kutu ön elemesi
    let bolgeYolu = false;
    for (let i = 0; i < y.p.length; i += 2) {
      if (icindeKutu(y.p[i], y.p[i + 1])) { bolgeYolu = true; break; }
    }
    if (!bolgeYolu) continue;

    const pay = YOL_PAY[y.s] ?? 0.42;

    // ---- Yaya çarşısı (s === 'yaya') ----
    if (y.s === 'yaya') {
      const pts = yenidenOrnekle(y.p, 2.5);
      const n = pts.length;
      const K = pts.map(([x, z, s], k) => {
        const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
        let tx = b[0] - a[0], tz = b[1] - a[1];
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        return { x, z, s, tx, tz, nx: -tz, nz: tx };
      });

      const yari = y.g / 2;
      const kenarW = Math.min(0.45, yari * 0.2);
      const icYari = Math.max(0.5, yari - kenarW);
      const yPay = pay + 0.04;

      for (let k = 0; k < n - 1; k++) {
        const A = K[k], B = K[k + 1];
        if (!icindeKutu((A.x + B.x) / 2, (A.z + B.z) / 2)) continue;
        const pY = (px, pz) => zemin.y(px, pz) + yPay;
        const col = k % 2 === 0 ? yayaAcik : yayaKoyu;
        const pt = (P, off) => {
          const px = P.x + P.nx * off, pz = P.z + P.nz * off;
          return [px, pY(px, pz), pz];
        };
        // Orta açık/koyu bant
        yayaAg.yonluDortgen(pt(A, icYari), pt(B, icYari), pt(B, -icYari), pt(A, -icYari), 0, 1, 0, col);
        // İki yanda koyu taş bordür şeridi
        yayaAg.yonluDortgen(pt(A, yari), pt(B, yari), pt(B, icYari), pt(A, icYari), 0, 1, 0, yayaKenar);
        yayaAg.yonluDortgen(pt(A, -icYari), pt(B, -icYari), pt(B, -yari), pt(A, -yari), 0, 1, 0, yayaKenar);
      }

      // Her ~20 m'de bir bank ve saksı/ağaççık (iki yanda şaşırtmalı, merkeze bakar)
      const toplamL = K[n - 1].s;
      const kenarOff = Math.max(1.2, yari - 1.25);
      let sira = 0;
      for (let mes = 10; mes < toplamL - 8; mes += 20, sira++) {
        const P = K.find((q) => q.s >= mes);
        if (!P || !icindeKutu(P.x, P.z)) continue;
        const yan = sira % 2 === 0 ? 1 : -1;
        // Bank (yan tarafta, yol ortasına dönük)
        const bx = P.x + P.nx * kenarOff * yan, bz = P.z + P.nz * kenarOff * yan;
        if (!binaIcinde(bx, bz)) {
          const rotB = Math.atan2(-P.nx * yan, -P.nz * yan);
          bankYer.push([bx, zemin.y(bx, bz) + pay + 0.04, bz, rotB, 1]);
        }
        // Karşı tarafta saksı/ağaççık
        const sx = P.x - P.nx * kenarOff * yan, sz = P.z - P.nz * kenarOff * yan;
        if (!binaIcinde(sx, sz)) {
          saksiYer.push([sx, zemin.y(sx, sz) + pay + 0.04, sz, (sira * 1.1) % 6.28, 0.92 + (sira % 3) * 0.08]);
        }
      }

      // İki uçta 5'er bariyer babası (bollard)
      const ucNoktalar = [K[Math.min(1, n - 1)], K[Math.max(0, n - 2)]];
      for (const U of ucNoktalar) {
        if (!U || !icindeKutu(U.x, U.z)) continue;
        const babaSay = 5, yay = Math.max(2, y.g - 1.6);
        for (let b = 0; b < babaSay; b++) {
          const off = -yay / 2 + (yay * b) / (babaSay - 1);
          const px = U.x + U.nx * off, pz = U.z + U.nz * off;
          if (!binaIcinde(px, pz)) babaYer.push([px, zemin.y(px, pz) + pay + 0.04, pz, 0, 1]);
        }
      }
      continue;
    }

    // ---- Araç yolları: 1,8 m kaldırım (0,15 m yüksek + bordür) ve ~25 m arayla direk ----
    const pts = yenidenOrnekle(y.p, 4.5);
    const n = pts.length;
    const K = pts.map(([x, z, s], k) => {
      const a = pts[Math.max(0, k - 1)], b = pts[Math.min(n - 1, k + 1)];
      let tx = b[0] - a[0], tz = b[1] - a[1];
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      return { x, z, s, tx, tz, nx: -tz, nz: tx };
    });

    const dIc = y.g / 2;
    const dDis = dIc + 1.8;
    const yuk = 0.15;

    for (const yan of [1, -1]) {
      for (let k = 0; k < n - 1; k++) {
        const A = K[k], B = K[k + 1];
        const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2;
        if (!icindeKutu(mx, mz)) continue;

        const aIx = A.x + A.nx * dIc * yan, aIz = A.z + A.nz * dIc * yan;
        const aDx = A.x + A.nx * dDis * yan, aDz = A.z + A.nz * dDis * yan;
        const bIx = B.x + B.nx * dIc * yan, bIz = B.z + B.nz * dIc * yan;
        const bDx = B.x + B.nx * dDis * yan, bDz = B.z + B.nz * dDis * yan;

        // Binanın içine giren kaldırım parçalarını atla
        const ortX = (aIx + aDx + bIx + bDx) / 4, ortZ = (aIz + aDz + bIz + bDz) / 4;
        const disOrtX = (aDx + bDx) / 2, disOrtZ = (aDz + bDz) / 2;
        if (binaIcinde(ortX, ortZ) || binaIcinde(disOrtX, disOrtZ)) continue;

        const yAI = zemin.y(aIx, aIz) + pay, yAD = zemin.y(aDx, aDz) + pay;
        const yBI = zemin.y(bIx, bIz) + pay, yBD = zemin.y(bDx, bDz) + pay;

        const pAIu = [aIx, yAI + yuk, aIz], pADu = [aDx, yAD + yuk, aDz];
        const pBIu = [bIx, yBI + yuk, bIz], pBDu = [bDx, yBD + yuk, bDz];
        const pAIa = [aIx, yAI - 0.05, aIz], pBIa = [bIx, yBI - 0.05, bIz];
        const pADa = [aDx, yAD - 0.18, aDz], pBDa = [bDx, yBD - 0.18, bDz];

        // Kaldırım üst yüzeyi
        kaldirimAg.yonluDortgen(pAIu, pBIu, pBDu, pADu, 0, 1, 0, kaldirimUst);
        // Yola bakan bordür yüzeyi (açık gri)
        kaldirimAg.yonluDortgen(pAIa, pBIa, pBIu, pAIu, -A.nx * yan, 0, -A.nz * yan, bordurRenk);
        // Dış kenar eteği (eğimde boşluk kalmasın)
        kaldirimAg.yonluDortgen(pADu, pBDu, pBDa, pADa, A.nx * yan, 0, A.nz * yan, disKenarRenk);
      }
    }

    // Aydınlatma direkleri: ~25 m arayla, iki yanda şaşırtmalı, kol yola doğru uzanır
    const toplamL = K[n - 1].s;
    const dDirek = dIc + 0.55;
    let dSira = 0;
    for (let mes = 12; mes < toplamL - 6; mes += 25, dSira++) {
      const P = K.find((q) => q.s >= mes);
      if (!P || !icindeKutu(P.x, P.z)) continue;
      const yan = dSira % 2 === 0 ? 1 : -1;
      const px = P.x + P.nx * dDirek * yan, pz = P.z + P.nz * dDirek * yan;
      if (binaIcinde(px, pz) || direkYakinMi(px, pz)) continue;
      direkKaydet(px, pz);
      const rot = Math.atan2(-P.nx * yan, -P.nz * yan);
      direkYer.push([px, zemin.y(px, pz) + pay + yuk, pz, rot, 1]);
    }
  }

  // Malzemeler: üslup kancasından (OutlineEffect InstancedMesh uyumsuzluğu için kontur kapalı)
  const yolM = malzeme('yol', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
  const yayaM = malzeme('yol', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
  const donatiM = malzeme('bina', { vertexColors: true });
  donatiM.userData.outlineParameters = { visible: false };

  const kGeo = kaldirimAg.geometri();
  if (kGeo) {
    const m = new THREE.Mesh(kGeo, yolM);
    m.name = 'kaldirim';
    m.receiveShadow = true;
    grup.add(m);
  }
  const yGeo = yayaAg.geometri();
  if (yGeo) {
    const m = new THREE.Mesh(yGeo, yayaM);
    m.name = 'yaya_doseme';
    m.receiveShadow = true;
    grup.add(m);
  }

  for (const m of [
    instancedKur(direkGeometrisi(), donatiM, direkYer, 'direkler'),
    instancedKur(bankGeometrisi(), donatiM, bankYer, 'banklar'),
    instancedKur(saksiGeometrisi(PALET), donatiM, saksiYer, 'saksilar'),
    instancedKur(babaGeometrisi(), donatiM, babaYer, 'babalar'),
  ]) {
    if (m) grup.add(m);
  }

  return grup;
}
