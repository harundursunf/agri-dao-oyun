// Ağrı Dağı eteği gerçekçi şantiye makineleri ve donatısı (Görev W — tamamen kodla, marka/logo yok):
//   - Kepçe, dozer ve damperli kamyon: santiye-makine.js (buradan da dışa aktarılır)
//   - Yaşayan şantiye donatısı: el işaretli işaretçi işçi, yürüyen işçiler, konteyner ofis, çit, ışık kuleleri,
//     yakıt tankı, jeneratör, seyyar tuvalet, uyarı tabelaları, tekerlek yıkama havuzu, yükleme/döküm alanları
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { karakterOlustur } from './karakter.js';
import { tabelaMesh } from './tabela.js';
export { kepceOlustur, dozerOlustur, kamyonOlustur } from './santiye-makine.js'; // kepçe, dozer ve damperli kamyon

export const SANTIYE_MERKEZ = { x: 7900, z: -13000 };

function mat(tur, renk, ek = {}) {
  if (AYAR.malzeme) return AYAR.malzeme(tur, { color: renk, ...ek }, THREE);
  return new THREE.MeshLambertMaterial({ color: renk });
}

const ekleKutu = (ust, w, h, d, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rx, ry, rz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  ust.add(mesh);
  return mesh;
};

// Yuvarlak nokta dokusu (kare piksel yerine): yumuşak = toz bulutu / duman, sert = toprak kırıntısı
const _noktaDoku = {};
export function noktaDokusu(yumusak) {
  if (typeof document === 'undefined') return null;
  const ad = yumusak ? 'y' : 's';
  if (_noktaDoku[ad]) return _noktaDoku[ad];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 31);
  if (yumusak) { gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.45, 'rgba(255,255,255,0.4)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.7, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (_noktaDoku[ad] = t);
}

// Çift katmanlı çamur / toprak parçacıkları + kuru toz bulutu (Points)
export function camurTozuOlustur(adet = 160) {
  const g = new THREE.Group();
  const katman = (say, renk, boyut, yercekimi) => {
    const pos = new Float32Array(say * 3), vel = new Float32Array(say * 3), omur = new Float32Array(say);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const tozMu = renk === '#bfa47e';
    const m = new THREE.PointsMaterial({ color: renk, size: boyut, map: noktaDokusu(tozMu), alphaTest: tozMu ? 0 : 0.5, transparent: true, opacity: tozMu ? 0.42 : 0.95, depthWrite: false });
    const pts = new THREE.Points(geo, m);
    pts.frustumCulled = false;
    pts.visible = false;
    g.add(pts);
    let sira = 0;
    return {
      yay(x, y, z, vx, vy, vz, n = 3) {
        pts.visible = true;
        for (let k = 0; k < n; k++) {
          const i = sira; sira = (sira + 1) % say;
          pos[i * 3] = x + (Math.random() - 0.5) * 0.85;
          pos[i * 3 + 1] = y + 0.15 + Math.random() * 0.3;
          pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.85;
          vel[i * 3] = vx + (Math.random() - 0.5) * 2.4;
          vel[i * 3 + 1] = vy + (yercekimi > 2 ? 1.5 + Math.random() * 1.9 : 0.8 + Math.random() * 0.9);
          vel[i * 3 + 2] = vz + (Math.random() - 0.5) * 2.4;
          omur[i] = yercekimi > 2 ? 0.48 + Math.random() * 0.42 : 0.95 + Math.random() * 0.75;
        }
      },
      guncelle(dt) {
        let canli = 0;
        for (let i = 0; i < say; i++) {
          if (omur[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
          omur[i] -= dt;
          vel[i * 3 + 1] -= yercekimi * dt;
          pos[i * 3] += vel[i * 3] * dt;
          pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
          pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
          canli++;
        }
        geo.attributes.position.needsUpdate = true;
        if (canli === 0) pts.visible = false;
      },
    };
  };
  const toprak = katman(adet, '#563a20', 0.13, 9.6); // minik kırıntılar (asıl toprak akışı kazi.js tanelerinde)
  const toz = katman(Math.round(adet * 0.65), '#bfa47e', 1.6, 0.35);
  return {
    points: g,
    yay(x, y, z, vx, vy, vz, say = 3) {
      toprak.yay(x, y, z, vx, vy, vz, say);
      toz.yay(x, y + 0.35, z, vx * 0.35, Math.max(0.3, vy * 0.35), vz * 0.35, Math.max(1, Math.ceil(say * 0.6)));
    },
    guncelle(dt) { toprak.guncelle(dt); toz.guncelle(dt); },
  };
}

// Baretli ve turuncu yelekli ayakta işçi yardımcısı
function santiyeIscisi(tohum, x, z, yon, zemin) {
  const baretM = mat('araba', '#f2c324');
  const yelekM = mat('araba', '#ff6c17');
  const k = karakterOlustur(tohum);
  k.grup.position.set(x, zemin.y(x, z), z);
  k.grup.rotation.y = yon;
  const baret = new THREE.Mesh(new THREE.SphereGeometry(0.145, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), baretM);
  baret.position.set(0, 1.72, 0);
  const yelek = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.25), yelekM);
  yelek.position.set(0, 1.24, 0);
  k.grup.add(baret, yelek);
  return k;
}

// Yaşayan şantiye donatısı: ofis, çit, ışık kuleleri, yakıt tankı, jeneratör, seyyar tuvalet,
// uyarı tabelaları, tekerlek yıkama havuzu, işaretçi işçi + yürüyen işçiler, yükleme & döküm alanları
export function santiyeDonatiKur(merkez, zemin, maxAniso = 4) {
  const grup = new THREE.Group();
  grup.name = 'santiye_donati';
  const { x: cx, z: cz } = merkez;

  const kontM = mat('bina', '#28567d');
  const beyazM = mat('bina', '#ece8df');
  const turuncuM = mat('araba', '#e8611a');
  const sariM = mat('araba', '#e3a214');
  const kirmiziM = mat('araba', '#b8291e');
  const maviM = mat('bina', '#2772b5');
  const direkM = mat('bina', '#464b54');
  const betonM = mat('yol', '#8d8b84');
  const suM = new THREE.MeshStandardMaterial({ color: '#5b6659', roughness: 0.16, metalness: 0.18, transparent: true, opacity: 0.86 });
  const lambaM = new THREE.MeshBasicMaterial({ color: '#fff4cf' });
  const toprakM = mat('arazi', '#856544');

  // 1) Konteyner ofis + "AĞRI DAĞI ŞANTİYESİ" tabelası
  const ox = cx - 26, oz = cz - 24, oy = zemin.y(ox, oz);
  ekleKutu(grup, 6.4, 2.75, 2.65, kontM, ox, oy + 1.28, oz, 0, 0.2);
  ekleKutu(grup, 6.6, 0.14, 2.85, beyazM, ox, oy + 2.70, oz, 0, 0.2);
  ekleKutu(grup, 1.0, 1.98, 0.12, beyazM, ox - 1.2, oy + 1.00, oz + 1.34, 0, 0.2);
  ekleKutu(grup, 1.45, 0.96, 0.12, mat('bina', '#263947'), ox + 1.3, oy + 1.58, oz + 1.34, 0, 0.2);
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({
      x: ox, y: oy + 3.52, z: oz + 1.38, nx: 0.2, nz: 1,
      en: 4.6, boy: 0.88, yazi: 'AĞRI DAĞI ŞANTİYESİ', renk: '#e3a214', yaziRenk: '#1c1f24',
    }, maxAniso);
    if (tab) grup.add(tab);
  }

  // 2) Dizel yakıt tankı + jeneratör + seyyar tuvalet (ofisin yanında)
  const yx = ox - 7.5, yz = oz + 1.2, yy = zemin.y(yx, yz);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 3.2, 12).rotateZ(Math.PI / 2), kirmiziM);
  tank.position.set(yx, yy + 1.32, yz);
  tank.castShadow = true;
  grup.add(tank);
  for (const ax of [-1.05, 1.05]) ekleKutu(grup, 0.28, 0.65, 1.55, direkM, yx + ax, yy + 0.34, yz);
  ekleKutu(grup, 0.55, 1.35, 0.42, beyazM, yx + 2.05, yy + 0.68, yz); // yakıt pompası

  const jx = ox + 7.2, jz = oz - 1.5, jy = zemin.y(jx, jz);
  ekleKutu(grup, 2.8, 1.65, 1.35, sariM, jx, jy + 0.85, jz); // jeneratör kabini
  ekleKutu(grup, 1.2, 0.72, 0.08, direkM, jx, jy + 0.95, jz + 0.70);
  const jEgzoz = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 7), direkM);
  jEgzoz.position.set(jx - 0.85, jy + 2.05, jz);
  grup.add(jEgzoz);

  const tx = ox + 11.4, tz = oz - 0.8, ty = zemin.y(tx, tz);
  ekleKutu(grup, 1.25, 2.30, 1.25, maviM, tx, ty + 1.15, tz); // seyyar tuvalet
  ekleKutu(grup, 1.32, 0.14, 1.32, beyazM, tx, ty + 2.34, tz);
  ekleKutu(grup, 0.78, 1.88, 0.06, beyazM, tx, ty + 1.02, tz + 0.64);

  // 3) Tekerlek yıkama havuzu (şantiye giriş/çıkış rampasında beton çamur havuzu + su fıskiye direkleri)
  const hx = cx - 22, hz = cz + 14, hy = zemin.y(hx, hz);
  ekleKutu(grup, 5.2, 0.32, 9.6, betonM, hx, hy + 0.10, hz);
  ekleKutu(grup, 0.42, 0.62, 9.6, betonM, hx - 2.45, hy + 0.34, hz);
  ekleKutu(grup, 0.42, 0.62, 9.6, betonM, hx + 2.45, hy + 0.34, hz);
  const havuzSu = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 7.6).rotateX(-Math.PI / 2), suM);
  havuzSu.position.set(hx, hy + 0.29, hz);
  grup.add(havuzSu);
  for (const sx of [-2.35, 2.35]) {
    ekleKutu(grup, 0.08, 1.45, 0.08, turuncuM, hx + sx, hy + 1.02, hz - 2.4);
    ekleKutu(grup, 0.08, 1.45, 0.08, turuncuM, hx + sx, hy + 1.02, hz + 2.4);
    ekleKutu(grup, 0.07, 0.07, 4.9, direkM, hx + sx, hy + 1.55, hz);
  }

  // 4) Şantiye çiti + 2 uyarı tabelası + 2 ışık kulesi
  for (let i = 0; i < 11; i++) {
    const fx = cx - 44 + i * 4.2, fz = cz - 34;
    const fy = zemin.y(fx, fz);
    ekleKutu(grup, 0.12, 1.35, 0.12, direkM, fx, fy + 0.65, fz);
    if (i < 10) {
      ekleKutu(grup, 4.2, 0.12, 0.06, i % 2 ? beyazM : turuncuM, fx + 2.1, fy + 1.05, fz);
      ekleKutu(grup, 4.2, 0.10, 0.06, i % 2 ? turuncuM : beyazM, fx + 2.1, fy + 0.55, fz);
    }
  }
  for (const [ux, uz, yazi, renk] of [
    [cx - 17, cz + 8, 'DİKKAT · İŞ MAKİNESİ', '#e3a214'],
    [ox + 3.8, oz + 5.2, 'BARET ZORUNLUDUR', '#2463b8'],
  ]) {
    const uy = zemin.y(ux, uz);
    ekleKutu(grup, 0.08, 2.2, 0.08, direkM, ux, uy + 1.1, uz);
    if (typeof document !== 'undefined') {
      const tb = tabelaMesh({
        x: ux, y: uy + 2.15, z: uz + 0.08, nx: 0, nz: 1,
        en: 2.2, boy: 0.62, yazi, renk, yaziRenk: renk === '#e3a214' ? '#1a1c20' : '#ffffff',
      }, maxAniso);
      if (tb) grup.add(tb);
    }
  }
  for (const [lx, lz] of [[cx - 18, cz - 14], [cx + 28, cz - 18]]) {
    const ly = zemin.y(lx, lz);
    ekleKutu(grup, 1.5, 0.95, 1.2, sariM, lx, ly + 0.45, lz);
    ekleKutu(grup, 0.22, 8.6, 0.22, direkM, lx, ly + 4.7, lz);
    ekleKutu(grup, 1.65, 0.45, 0.35, lambaM, lx, ly + 9.0, lz);
  }

  // 5) İşaretçi işçi (kepçe yükleme cebinde el işaretleriyle kamyon yönlendirir!) + 3 yürüyen işçi
  const isaretci = santiyeIscisi(705, cx - 2.2, cz + 1.2, 0.4, zemin);
  // Elinde turuncu işaret çubuğu
  const cubuk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6), turuncuM);
  cubuk.position.set(0.32, 1.36, 0.26);
  cubuk.rotation.x = 0.6;
  isaretci.grup.add(cubuk);
  grup.add(isaretci.grup);

  const yuruyenIsciler = [
    { k: santiyeIscisi(701, ox + 4.5, oz + 3.0, 0.8, zemin), ax: ox + 4.5, az: oz + 3.0, bx: cx - 10, bz: cz - 14, faz: 0.1 },
    { k: santiyeIscisi(702, cx + 10, cz - 14, -1.2, zemin), ax: cx + 10, az: cz - 14, bx: cx + 22, bz: cz - 10, faz: 1.7 },
    { k: santiyeIscisi(704, cx + 38, cz + 14, -2.3, zemin), ax: cx + 38, az: cz + 14, bx: cx + 44, bz: cz + 8, faz: 3.1 },
  ];
  for (const y of yuruyenIsciler) grup.add(y.k.grup);

  // 6) Hazır toprak yığınları
  // Kazı alanı varsa gerçek toprak tepesi (kazi.yiginKur: kazılır, itilir, üstüne çıkılır, göçer); yoksa basit koni
  for (const [tx2, tz2, r, h, tohum] of [[cx - 12, cz + 22, 6.2, 3.2, 3], [cx + 22, cz - 26, 7.5, 3.8, 7], [cx - 40, cz + 4, 4.5, 2.2, 11]]) {
    if (zemin.yiginKur) { zemin.yiginKur(tx2, tz2, r, h, tohum); continue; }
    const ty2 = zemin.y(tx2, tz2);
    const yigin = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), toprakM);
    yigin.position.set(tx2, ty2 + h * 0.42, tz2);
    yigin.receiveShadow = true;
    yigin.castShadow = true;
    grup.add(yigin);
  }

  // Arazi eğimine tam oturan zemin halkası (eğimli toprakta yarı gömülmez)
  const zeminHalka = (hx0, hz0, rIc, rDis, renk, op) => {
    const seg = 32, pos = [], idx = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const x1 = hx0 + c * rIc, z1 = hz0 + s * rIc;
      const x2 = hx0 + c * rDis, z2 = hz0 + s * rDis;
      pos.push(x1, zemin.y(x1, z1) + 0.14, z1, x2, zemin.y(x2, z2) + 0.14, z2);
      if (i < seg) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    const hm = new THREE.MeshBasicMaterial({ color: renk, side: THREE.DoubleSide, transparent: true, opacity: op });
    hm.userData.outlineParameters = { visible: false };
    return new THREE.Mesh(g, hm);
  };

  // 7) Kamyon yükleme yanaşma cebi (kepçenin 5,8 m kol menzili içinde!)
  const yuklemeAlani = { x: cx - 0.8, z: cz - 1.2, r: 5.5 };
  grup.add(zeminHalka(yuklemeAlani.x, yuklemeAlani.z, 3.2, 3.65, '#42d474', 0.62));

  // 8) Döküm alanı (kamyonun toprağı döküp para kazandığı işaretli bölge)
  const dokumAlani = { x: cx + 44, z: cz + 18, r: 14 };
  grup.add(zeminHalka(dokumAlani.x, dokumAlani.z, 8.2, 9.2, '#f2b938', 0.72));

  const koniGeo = new THREE.ConeGeometry(0.24, 0.72, 7);
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * 2 * i) / 10;
    const kx = dokumAlani.x + Math.sin(a) * 10.5, kz = dokumAlani.z + Math.cos(a) * 10.5;
    const koni = new THREE.Mesh(koniGeo, turuncuM);
    koni.position.set(kx, zemin.y(kx, kz) + 0.35, kz);
    grup.add(koni);
  }

  let animZaman = 0;
  function guncelle(dt) {
    animZaman += dt;
    // İşaretçi işçi canlı el işaretleriyle yönlendirir
    isaretci.animasyon(dt, { hiz: 0, elSalla: true });
    cubuk.rotation.z = Math.sin(animZaman * 5.2) * 0.55;
    // Yürüyen şantiye işçileri iki nokta arasında gidip gelir
    for (const w of yuruyenIsciler) {
      const s = 0.5 + 0.5 * Math.sin(animZaman * 0.22 + w.faz);
      const ileri = Math.cos(animZaman * 0.22 + w.faz) >= 0;
      const wx = w.ax + (w.bx - w.ax) * s;
      const wz = w.az + (w.bz - w.az) * s;
      w.k.grup.position.set(wx, zemin.y(wx, wz), wz);
      w.k.grup.rotation.y = Math.atan2((w.bx - w.ax) * (ileri ? 1 : -1), (w.bz - w.az) * (ileri ? 1 : -1));
      w.k.animasyon(dt, { hiz: 1.35, kosuyor: false });
    }
  }

  return { grup, isciler: [isaretci, ...yuruyenIsciler.map((w) => w.k)], dokumAlani, yuklemeAlani, guncelle };
}
