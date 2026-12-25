// Doğubayazıt pasajları (kodla): çarşıda 3 pasaj girişi ("Çarşı Pasajı", "Yeni Pasaj", "Merkez Pasajı")
// + y = -2000'de ayrı iki katlı iç mekân (desenli karo zemin, iki yanda 6 vitrinli dükkân,
// raflar/mallar, tabela.js tabelaları, ortada merdivenli 2. kat galerisi, tavan lambaları,
// el sallayan dükkân sahipleri ve pasaj uğultusu).
import { ilceListe } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { tabelaMesh } from './tabela.js';
import { karakterOlustur } from './karakter.js';

export const IC_Y = -2000;

// Çarşıda (yaya caddesi ve ana cadde kenarı) gerçek bina cephelerine oturan 3 genel pasaj girişi
export const PASAJ_GIRISLERI = ilceListe('pasajlar') ?? [
  { id: 'carsi-pasaji',  ad: 'Çarşı Pasajı',  renk: '#7c2220', yaziRenk: '#f7e4b2', x: -3963.6, z: -2864.8, nx: -0.517, nz: 0.856 },
  { id: 'yeni-pasaj',    ad: 'Yeni Pasaj',    renk: '#1f4163', yaziRenk: '#f4efe2', x: -3886.3, z: -2790.4, nx: 0.571,  nz: -0.821 },
  { id: 'merkez-pasaji', ad: 'Merkez Pasajı', renk: '#22523a', yaziRenk: '#f5e6b8', x: -4086.0, z: -2943.7, nx: 0.608,  nz: -0.794 },
];

function karoDokusu(maxAniso = 4) {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#ece3d0';
  x.fillRect(0, 0, 256, 256);
  // Karo baklava ve kenar deseni
  x.fillStyle = '#d8c7a7';
  x.fillRect(0, 0, 128, 128);
  x.fillRect(128, 128, 128, 128);
  x.fillStyle = '#a8845a';
  x.beginPath();
  x.moveTo(128, 92); x.lineTo(164, 128); x.lineTo(128, 164); x.lineTo(92, 128);
  x.closePath(); x.fill();
  x.strokeStyle = 'rgba(70, 56, 42, 0.22)';
  x.lineWidth = 3;
  x.strokeRect(1.5, 1.5, 125, 125);
  x.strokeRect(129.5, 1.5, 125, 125);
  x.strokeRect(1.5, 129.5, 125, 125);
  x.strokeRect(129.5, 129.5, 125, 125);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 20);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Dış cepheye pasaj kapısı ve "PASAJ" tabelası
function disGirisKur(g, zemin, maxAniso) {
  const grup = new THREE.Group();
  grup.name = `giris_${g.id}`;
  const y = zemin.y(g.x + g.nx * 1.4, g.z + g.nz * 1.4);
  const yon = Math.atan2(g.nx, g.nz);
  grup.position.set(g.x + g.nx * 0.18, y, g.z + g.nz * 0.18);
  grup.rotation.y = yon;

  const cerceveM = new THREE.MeshLambertMaterial({ color: '#32363d' });
  const camM = new THREE.MeshBasicMaterial({ color: '#ffe6b8' }); // içeriden sıcak pasaj ışığı
  const tenteM = new THREE.MeshLambertMaterial({ color: g.renk });

  // Kapı sövesi + çift camlı giriş + üst tente
  const sol = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 0.36), cerceveM);
  sol.position.set(-1.55, 1.5, 0);
  const sag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.0, 0.36), cerceveM);
  sag.position.set(1.55, 1.5, 0);
  const ust = new THREE.Mesh(new THREE.BoxGeometry(3.34, 0.28, 0.42), cerceveM);
  ust.position.set(0, 3.05, 0.04);
  const cam = new THREE.Mesh(new THREE.PlaneGeometry(2.88, 2.86), camM);
  cam.position.set(0, 1.45, 0.08);
  const orta = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.86, 0.14), cerceveM);
  orta.position.set(0, 1.45, 0.10);
  const tente = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.14, 0.95), tenteM);
  tente.position.set(0, 3.25, 0.42);
  tente.rotation.x = 0.15;
  grup.add(sol, sag, ust, cam, orta, tente);

  // Pasaj tabelası (tabela.js)
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({
      x: 0, y: 3.68, z: 0.24, nx: 0, nz: 1,
      en: 3.6, boy: 0.72,
      yazi: g.ad.toUpperCase('tr-TR'),
      renk: g.renk, yaziRenk: g.yaziRenk,
    }, maxAniso);
    if (tab) grup.add(tab);
  }
  return grup;
}

// Tek dükkân vitrini + raflar + türe özgü kodla mallar + tabela
function dukkanKur(icGrup, { x, y, z, yan, tur, ad, renk, yaziRenk, der = 3.1 }, maxAniso) {
  // yan: -1 sol sıra (+X'e bakar), +1 sağ sıra (-X'e bakar)
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = yan < 0 ? Math.PI / 2 : -Math.PI / 2;

  const duvarM = new THREE.MeshLambertMaterial({ color: '#efe8da' });
  const ahsapM = new THREE.MeshLambertMaterial({ color: '#7a5233' });
  const koyuM = new THREE.MeshLambertMaterial({ color: '#2b2f36' });
  const camM = new THREE.MeshLambertMaterial({ color: '#b7d4e6', transparent: true, opacity: 0.28 });

  const W = 4.6, H = 3.55, D = der;
  const ekle = (geo, m, px, py, pz, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rx, ry, rz);
    g.add(mesh);
    return mesh;
  };

  // Arka ve yan duvarlar
  ekle(new THREE.BoxGeometry(W, H, 0.14), duvarM, 0, H / 2, -D / 2);
  ekle(new THREE.BoxGeometry(0.14, H, D), duvarM, -W / 2, H / 2, 0);
  ekle(new THREE.BoxGeometry(0.14, H, D), duvarM, W / 2, H / 2, 0);

  // Ön cam vitrin (sağda 1,2 m giriş kapısı açık)
  ekle(new THREE.BoxGeometry(W, 0.22, 0.24), koyuM, 0, H - 0.11, D / 2);
  ekle(new THREE.BoxGeometry(0.10, H, 0.16), koyuM, 2.25, H / 2, D / 2);
  ekle(new THREE.BoxGeometry(3.0, 0.55, 0.16), koyuM, -0.75, 0.275, D / 2);
  ekle(new THREE.BoxGeometry(3.0, 2.35, 0.05), camM, -0.75, 1.72, D / 2);
  ekle(new THREE.BoxGeometry(0.10, H, 0.16), koyuM, 0.78, H / 2, D / 2);
  ekle(new THREE.BoxGeometry(0.10, H, 0.16), koyuM, -2.25, H / 2, D / 2);
  // Kapı: kapalı cam kanat (dükkâna girilmez, vitrinden bakılır)
  ekle(new THREE.BoxGeometry(1.36, 2.86, 0.04), camM, 1.51, 1.45, D / 2);
  ekle(new THREE.BoxGeometry(1.42, 0.14, 0.07), koyuM, 1.52, 0.07, D / 2);
  ekle(new THREE.BoxGeometry(1.42, 0.10, 0.07), koyuM, 1.52, 2.90, D / 2);
  ekle(new THREE.BoxGeometry(0.05, 0.62, 0.05), ahsapM, 0.98, 1.12, D / 2 + 0.06);

  // Arka duvar rafları (3 kat)
  for (const ry of [0.95, 1.65, 2.35]) {
    ekle(new THREE.BoxGeometry(3.9, 0.07, 0.45), ahsapM, 0, ry, -D / 2 + 0.32);
  }

  // Dükkân türüne göre kodla mallar ve vitrin
  if (tur === 'kuyumcu') {
    const kadifeM = new THREE.MeshLambertMaterial({ color: '#1b2642' });
    const altinM = new THREE.MeshLambertMaterial({ color: '#f2c138', emissive: '#4d3605' });
    ekle(new THREE.BoxGeometry(2.6, 0.95, 0.68), kadifeM, -0.75, 0.48, D / 2 - 0.55);
    for (let i = -2; i <= 2; i++) {
      ekle(new THREE.TorusGeometry(0.11, 0.025, 6, 12), altinM, -0.75 + i * 0.44, 1.02, D / 2 - 0.55, Math.PI / 2);
      ekle(new THREE.BoxGeometry(0.14, 0.05, 0.09), altinM, -0.75 + i * 0.44, 1.01, D / 2 - 0.35);
    }
    for (const ry of [1.05, 1.75]) for (let i = -3; i <= 3; i++) {
      ekle(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 8), altinM, i * 0.48, ry, -D / 2 + 0.32);
    }
  } else if (tur === 'ayakkabi') {
    const renkler = ['#b83227', '#262930', '#966134', '#ece8df', '#2d577c'];
    let idx = 0;
    for (const ry of [1.06, 1.76, 2.46]) {
      for (let i = -4; i <= 4; i++) {
        const m = new THREE.MeshLambertMaterial({ color: renkler[idx++ % renkler.length] });
        ekle(new THREE.BoxGeometry(0.12, 0.10, 0.28), m, i * 0.40 - 0.07, ry, -D / 2 + 0.32);
        ekle(new THREE.BoxGeometry(0.12, 0.10, 0.28), m, i * 0.40 + 0.08, ry, -D / 2 + 0.32);
      }
    }
    // Vitrin podyumu
    ekle(new THREE.BoxGeometry(2.4, 0.35, 0.65), ahsapM, -0.75, 0.72, D / 2 - 0.48);
    for (let i = -2; i <= 2; i++) {
      const m = new THREE.MeshLambertMaterial({ color: renkler[(i + 5) % renkler.length] });
      ekle(new THREE.BoxGeometry(0.13, 0.11, 0.28), m, -0.75 + i * 0.45, 0.96, D / 2 - 0.48, 0, 0.3);
    }
  } else if (tur === 'giyim') {
    const kRenk = ['#c93b2b', '#2b597a', '#d9a441', '#45704a', '#7c3c63', '#e8e2d5'];
    // Orta askılık borusu ve renkli giysiler
    ekle(new THREE.CylinderGeometry(0.025, 0.025, 2.5, 6).rotateZ(Math.PI / 2), koyuM, -0.75, 1.85, D / 2 - 0.55);
    for (let i = 0; i < 6; i++) {
      const m = new THREE.MeshLambertMaterial({ color: kRenk[i] });
      ekle(new THREE.BoxGeometry(0.14, 0.85, 0.46), m, -1.8 + i * 0.42, 1.38, D / 2 - 0.55);
    }
    // Raflarda katlı kazak yığınları
    for (const ry of [1.12, 1.82]) for (let i = -3; i <= 3; i++) {
      const m = new THREE.MeshLambertMaterial({ color: kRenk[(i + 6) % kRenk.length] });
      ekle(new THREE.BoxGeometry(0.38, 0.22, 0.34), m, i * 0.52, ry, -D / 2 + 0.32);
    }
  } else if (tur === 'telefon') {
    const camTez = new THREE.MeshLambertMaterial({ color: '#d8e6f0' });
    const ekranM = new THREE.MeshBasicMaterial({ color: '#58b4eb' });
    ekle(new THREE.BoxGeometry(2.6, 0.95, 0.65), camTez, -0.75, 0.48, D / 2 - 0.55);
    for (let i = -3; i <= 3; i++) {
      ekle(new THREE.BoxGeometry(0.11, 0.02, 0.20), koyuM, -0.75 + i * 0.32, 0.98, D / 2 - 0.55);
      ekle(new THREE.BoxGeometry(0.09, 0.022, 0.16), ekranM, -0.75 + i * 0.32, 0.985, D / 2 - 0.55);
    }
    const kilif = ['#d94032', '#2669b2', '#e8b931', '#2c8c64', '#85469e'];
    for (let i = -4; i <= 4; i++) for (const ry of [1.18, 1.88]) {
      ekle(new THREE.BoxGeometry(0.12, 0.22, 0.04), new THREE.MeshLambertMaterial({ color: kilif[(i + 9) % kilif.length] }), i * 0.38, ry, -D / 2 + 0.22);
    }
  } else if (tur === 'hediyelik') {
    const bakirM = new THREE.MeshLambertMaterial({ color: '#b86832' });
    const kilimM = new THREE.MeshLambertMaterial({ color: '#9c2c24' });
    const kilim2M = new THREE.MeshLambertMaterial({ color: '#d6a33a' });
    // Duvarda asılı kilim motifi
    ekle(new THREE.BoxGeometry(1.1, 1.5, 0.05), kilimM, -1.1, 1.8, -D / 2 + 0.12);
    ekle(new THREE.BoxGeometry(0.6, 0.9, 0.06), kilim2M, -1.1, 1.8, -D / 2 + 0.13);
    ekle(new THREE.BoxGeometry(1.1, 1.5, 0.05), kilim2M, 1.1, 1.8, -D / 2 + 0.12);
    ekle(new THREE.BoxGeometry(0.6, 0.9, 0.06), kilimM, 1.1, 1.8, -D / 2 + 0.13);
    // Raflarda bakır ibrikler / vazolar
    for (const ry of [1.15, 1.85]) for (let i = -2; i <= 2; i++) {
      ekle(new THREE.CylinderGeometry(0.07, 0.13, 0.34, 8), bakirM, i * 0.65, ry, -D / 2 + 0.34);
    }
  } else if (tur === 'cay') {
    const bakirM = new THREE.MeshLambertMaterial({ color: '#c47738' });
    const cayM = new THREE.MeshBasicMaterial({ color: '#9e2618' });
    const tezgahM = new THREE.MeshLambertMaterial({ color: '#8f5d38' });
    // Tezgah ve büyük bakır çay kazanı / semaver
    ekle(new THREE.BoxGeometry(2.7, 0.96, 0.72), tezgahM, -0.75, 0.48, D / 2 - 0.55);
    ekle(new THREE.CylinderGeometry(0.28, 0.30, 0.78, 10), bakirM, -1.45, 1.35, D / 2 - 0.55);
    ekle(new THREE.CylinderGeometry(0.08, 0.10, 0.36, 8), bakirM, -1.45, 1.90, D / 2 - 0.55);
    // Tepside ince belli çay bardakları
    for (let i = 0; i < 4; i++) {
      ekle(new THREE.CylinderGeometry(0.035, 0.028, 0.11, 6), cayM, -0.5 + i * 0.16, 1.02, D / 2 - 0.52);
    }
  }

  // Dükkân tabelası (tabela.js)
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({
      x: 0, y: H - 0.16, z: D / 2 + 0.14, nx: 0, nz: 1,
      en: 3.4, boy: 0.58,
      yazi: ad, renk, yaziRenk,
    }, maxAniso);
    if (tab) g.add(tab);
  }

  icGrup.add(g);
}

// İki katlı pasaj iç mekânı (y = IC_Y)
function icMekanKur(maxAniso) {
  const grup = new THREE.Group();
  grup.name = 'pasaj_ic_mekan';
  grup.position.set(0, IC_Y, 0);
  grup.visible = false;

  const duvarM = new THREE.MeshLambertMaterial({ color: '#e8decb' });
  const sutunM = new THREE.MeshLambertMaterial({ color: '#d4c6ac' });
  const tavanM = new THREE.MeshLambertMaterial({ color: '#f2ece0' });
  const mermerM = new THREE.MeshLambertMaterial({ color: '#dfd6c5' });
  const demirM = new THREE.MeshLambertMaterial({ color: '#343840' });
  const pirincM = new THREE.MeshLambertMaterial({ color: '#d4a644' });
  const lambaM = new THREE.MeshBasicMaterial({ color: '#fff6de' });
  const camKorkulukM = new THREE.MeshLambertMaterial({ color: '#b9d6e8', transparent: true, opacity: 0.34 });

  const karo = karoDokusu(maxAniso);
  const zeminM = karo
    ? new THREE.MeshLambertMaterial({ map: karo })
    : new THREE.MeshLambertMaterial({ color: '#dfd4be' });

  const ekle = (geo, m, px, py, pz, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rx, ry, rz);
    mesh.receiveShadow = true;
    grup.add(mesh);
    return mesh;
  };

  // 1) Zemin, dış duvarlar ve 8.4 m tavan (14 m × 34 m)
  ekle(new THREE.PlaneGeometry(14.4, 34.4), zeminM, 0, 0, 0, -Math.PI / 2);
  ekle(new THREE.PlaneGeometry(14.4, 34.4), tavanM, 0, 8.4, 0, Math.PI / 2);
  ekle(new THREE.BoxGeometry(0.4, 8.5, 34.6), duvarM, -7.2, 4.25, 0);
  ekle(new THREE.BoxGeometry(0.4, 8.5, 34.6), duvarM, 7.2, 4.25, 0);
  ekle(new THREE.BoxGeometry(14.6, 8.5, 0.4), duvarM, 0, 4.25, -17.2);
  // Ön duvar (+Z = +17) + cam çıkış kapısı
  ekle(new THREE.BoxGeometry(5.2, 8.5, 0.4), duvarM, -4.6, 4.25, 17.2);
  ekle(new THREE.BoxGeometry(5.2, 8.5, 0.4), duvarM, 4.6, 4.25, 17.2);
  ekle(new THREE.BoxGeometry(4.2, 5.2, 0.4), duvarM, 0, 5.9, 17.2);
  ekle(new THREE.BoxGeometry(3.8, 3.2, 0.08), camKorkulukM, 0, 1.6, 17.0);
  if (typeof document !== 'undefined') {
    const cikTab = tabelaMesh({ x: 0, y: 3.55, z: 16.95, nx: 0, nz: -1, en: 2.2, boy: 0.48, yazi: 'ÇIKIŞ · F', renk: '#24663c', yaziRenk: '#ffffff' }, maxAniso);
    if (cikTab) grup.add(cikTab);
  }

  // 2) İkinci kat açık galeri döşemesi (Y = 4.0) + galeri korkulukları + sütunlar
  ekle(new THREE.BoxGeometry(3.9, 0.24, 34.2), mermerM, -5.15, 3.92, 0);
  ekle(new THREE.BoxGeometry(3.9, 0.24, 34.2), mermerM, 5.15, 3.92, 0);
  ekle(new THREE.BoxGeometry(6.6, 0.24, 6.4), mermerM, 0, 3.92, -13.9); // arka köprü
  ekle(new THREE.BoxGeometry(6.6, 0.24, 5.4), mermerM, 0, 3.92, 14.3);  // ön köprü

  // Galeri cam + pirinç korkulukları
  ekle(new THREE.BoxGeometry(0.06, 1.0, 22.4), camKorkulukM, -3.22, 4.54, 0.4);
  ekle(new THREE.BoxGeometry(0.06, 1.0, 22.4), camKorkulukM, 3.22, 4.54, 0.4);
  ekle(new THREE.BoxGeometry(0.10, 0.07, 22.6), pirincM, -3.22, 5.05, 0.4);
  ekle(new THREE.BoxGeometry(0.10, 0.07, 22.6), pirincM, 3.22, 5.05, 0.4);
  // Ön köprü korkuluğu + arka köprü korkuluğu (merdiven açıklığı hariç)
  ekle(new THREE.BoxGeometry(6.5, 1.0, 0.06), camKorkulukM, 0, 4.54, 11.62);
  ekle(new THREE.BoxGeometry(6.5, 0.07, 0.10), pirincM, 0, 5.05, 11.62);
  for (const sx of [-2.25, 2.25]) {
    ekle(new THREE.BoxGeometry(1.9, 1.0, 0.06), camKorkulukM, sx, 4.54, -10.72);
    ekle(new THREE.BoxGeometry(1.9, 0.07, 0.10), pirincM, sx, 5.05, -10.72);
  }
  // Taşıyıcı pasaj sütunları
  for (const sz of [-10.7, -3.2, 4.2, 11.6]) for (const sx of [-3.35, 3.35]) {
    ekle(new THREE.BoxGeometry(0.36, 8.4, 0.36), sutunM, sx, 4.2, sz);
  }

  // 3) Ortada 2. kata çıkan mermer merdiven (Z = -4.5 → -10.7, Y = 0 → 4.0)
  const basamakSay = 16;
  const mZ0 = -4.5, mZ1 = -10.7, mGen = 2.6;
  for (let i = 0; i < basamakSay; i++) {
    const t = (i + 1) / basamakSay;
    const bz = mZ0 + ((mZ1 - mZ0) * (i + 0.5)) / basamakSay;
    const by = 4.0 * t;
    ekle(new THREE.BoxGeometry(mGen, by, (Math.abs(mZ1 - mZ0) / basamakSay) + 0.06), mermerM, 0, by / 2, bz);
  }
  // Merdiven yan korkulukları
  const mUzun = Math.hypot(mZ1 - mZ0, 4.0);
  const mAci = Math.atan2(4.0, Math.abs(mZ1 - mZ0));
  for (const sx of [-mGen / 2 - 0.05, mGen / 2 + 0.05]) {
    ekle(new THREE.BoxGeometry(0.08, 0.08, mUzun), pirincM, sx, 2.95, (mZ0 + mZ1) / 2, mAci);
    ekle(new THREE.BoxGeometry(0.08, 0.85, mUzun), camKorkulukM, sx, 2.52, (mZ0 + mZ1) / 2, mAci);
  }

  // 4) Zemin kat 6 dükkân (sol 3 + sağ 3) + 2. kat 4 galeri dükkânı
  const altDukkanlar = [
    { x: -5.45, y: 0, z: 8.4,  yan: -1, tur: 'kuyumcu',   ad: 'KUYUMCU',   renk: '#1c2b4a', yaziRenk: '#f2c957' },
    { x: -5.45, y: 0, z: 1.6,  yan: -1, tur: 'ayakkabi',  ad: 'AYAKKABI',  renk: '#6b3e26', yaziRenk: '#f5ead6' },
    { x: -5.45, y: 0, z: -5.2, yan: -1, tur: 'giyim',     ad: 'GİYİM',     renk: '#245863', yaziRenk: '#ffffff' },
    { x: 5.45,  y: 0, z: 8.4,  yan: 1,  tur: 'telefon',   ad: 'TELEFON',   renk: '#1e5288', yaziRenk: '#ffffff' },
    { x: 5.45,  y: 0, z: 1.6,  yan: 1,  tur: 'hediyelik', ad: 'HEDİYELİK', renk: '#8f2520', yaziRenk: '#f5dc93' },
    { x: 5.45,  y: 0, z: -5.2, yan: 1,  tur: 'cay',       ad: 'ÇAY OCAĞI', renk: '#9c4b28', yaziRenk: '#fff2d4' },
  ];
  const ustDukkanlar = [ // önleri |x| = 4,47: korkulukla araları 1,2 m
    { x: -5.72, y: 4.04, z: 6.0,  der: 2.5, yan: -1, tur: 'giyim',     ad: 'TERZİ & GİYİM', renk: '#344c63', yaziRenk: '#f5efe2' },
    { x: -5.72, y: 4.04, z: -2.0, der: 2.5, yan: -1, tur: 'hediyelik', ad: 'HALI & KİLİM',  renk: '#7d2824', yaziRenk: '#f5df9c' },
    { x: 5.72,  y: 4.04, z: 6.0,  der: 2.5, yan: 1,  tur: 'kuyumcu',   ad: 'SAAT & TAKI',   renk: '#2a3642', yaziRenk: '#e8c464' },
    { x: 5.72,  y: 4.04, z: -2.0, der: 2.5, yan: 1,  tur: 'ayakkabi',  ad: 'ÇANTA & DERİ',  renk: '#5c3c24', yaziRenk: '#f5ebd8' },
  ];
  for (const dk of [...altDukkanlar, ...ustDukkanlar]) dukkanKur(grup, dk, maxAniso);

  // Çay ocağı önünde alçak çay masaları + bakır semaver + koridor vitrin stantları (rulo halılar, giyim askısı, takı vitrini)
  const ahsapM = new THREE.MeshLambertMaterial({ color: '#7a5233' });
  const bakirM = new THREE.MeshLambertMaterial({ color: '#c47938' });
  for (const tz of [-3.4, -6.6]) {
    ekle(new THREE.BoxGeometry(0.75, 0.06, 0.75), ahsapM, 2.75, 0.52, tz);
    ekle(new THREE.BoxGeometry(0.12, 0.52, 0.12), demirM, 2.75, 0.26, tz);
    ekle(new THREE.BoxGeometry(0.32, 0.36, 0.32), ahsapM, 2.75, 0.18, tz + 0.62); // merdivenin yanından arkaya geçiş açık kalsın
  }
  ekle(new THREE.CylinderGeometry(0.18, 0.20, 0.56, 10), bakirM, 2.75, 0.84, -3.4); // parlak semaver
  // Hediyelik & Halı önünde renkli rulo halı/kilim sepeti
  const haliRenk = ['#9e2420', '#1f4e7a', '#c98e26', '#2c6b48', '#7d2a4d'];
  haliRenk.forEach((hr, i) => {
    const rm = new THREE.MeshLambertMaterial({ color: hr });
    ekle(new THREE.CylinderGeometry(0.11, 0.11, 1.32, 8), rm, 2.95 + (i % 2) * 0.22, 0.66, 0.6 + i * 0.24, 0.12, 0, -0.08);
  });
  // Giyim önünde askılık (renkli ceketler/kazaklar)
  ekle(new THREE.BoxGeometry(0.06, 1.55, 0.06), demirM, -3.10, 0.78, -6.2);
  ekle(new THREE.BoxGeometry(0.06, 1.55, 0.06), demirM, -3.10, 0.78, -4.4);
  ekle(new THREE.BoxGeometry(0.05, 0.05, 1.85), pirincM, -3.10, 1.50, -5.3);
  ['#2e5478', '#8f2c24', '#385e46', '#c29838', '#42384c'].forEach((gr, i) => {
    ekle(new THREE.BoxGeometry(0.28, 0.72, 0.22), new THREE.MeshLambertMaterial({ color: gr }), -3.10, 1.12, -5.95 + i * 0.32);
  });
  // Orta koridorda cam kuyumcu/hediyelik ada vitrini
  ekle(new THREE.BoxGeometry(1.4, 0.85, 2.2), ahsapM, 0, 0.42, 6.2);
  ekle(new THREE.BoxGeometry(1.36, 0.65, 2.12), camKorkulukM, 0, 1.16, 6.2);
  for (let i = 0; i < 4; i++) ekle(new THREE.CylinderGeometry(0.09, 0.12, 0.24, 8), pirincM, (i % 2 ? 0.32 : -0.32), 0.98, 5.6 + Math.floor(i / 2) * 1.1);

  // 5) Tavan lambaları + sıcak iç mekân ışıkları (yalnız içerideyken görünür!)
  for (const lz of [-12, -5, 2, 9, 14]) {
    ekle(new THREE.BoxGeometry(2.8, 0.10, 0.55), lambaM, 0, 8.28, lz);
    ekle(new THREE.BoxGeometry(0.6, 0.08, 1.4), lambaM, -4.6, 3.74, lz);
    ekle(new THREE.BoxGeometry(0.6, 0.08, 1.4), lambaM, 4.6, 3.74, lz);
  }

  const icHemi = new THREE.HemisphereLight('#fff6e5', '#bfa888', 1.45);
  grup.add(icHemi);
  for (const lz of [-9, 1, 11]) {
    const pt = new THREE.PointLight('#ffe8c4', 42, 24, 1.35);
    pt.position.set(0, 7.2, lz);
    grup.add(pt);
  }

  // 6) Dükkân sahipleri (karakter.js, farklı tohumlar; durur ve ara sıra el sallar!)
  const sahipler = [
    { tohum: 101, x: -3.25, y: 0,    z: 9.2,  yon: Math.PI / 2,  faz: 0.4 },
    { tohum: 204, x: 3.25,  y: 0,    z: 2.4,  yon: -Math.PI / 2, faz: 2.1 },
    { tohum: 309, x: 3.10,  y: 0,    z: -4.2, yon: -Math.PI / 2, faz: 3.8 },
    { tohum: 415, x: -3.25, y: 0,    z: -3.75, yon: Math.PI / 2,  faz: 5.0 },
    { tohum: 522, x: -4.26, y: 4.04, z: 5.4, yon: Math.PI / 2,  faz: 1.3 },
  ].map((s) => {
    const kar = karakterOlustur(s.tohum);
    kar.grup.position.set(s.x, s.y, s.z);
    kar.grup.rotation.y = s.yon;
    grup.add(kar.grup);
    return { ...s, kar };
  });

  // 7) Pasaj içinde gezen ve vitrinlere bakan 6 müşteri (zemin + 2. kat galerisi)
  const musteriler = [
    { tohum: 611, x: -1.8, y: 0,    z0: 12.0, z1: -3.0, hiz: 0.95 },
    { tohum: 622, x: 1.7,  y: 0,    z0: -2.5, z1: 11.5, hiz: 0.85 },
    { tohum: 633, x: -2.6, y: 0,    z0: 2.5,  z1: 7.8,  hiz: 0.70 },
    { tohum: 644, x: 2.45, y: 0,    z0: 9.5,  z1: 3.2,  hiz: 0.75 },
    { tohum: 655, x: -2.4, y: 4.04, z0: -11.9, z1: -15.6, hiz: 0.80 }, // üst katta köprülerde: yan koridor iki kişiye dar
    { tohum: 666, x: 2.4,  y: 4.04, z0: 15.6,  z1: 12.6,  hiz: 0.90 },
  ].map((m) => {
    const kar = karakterOlustur(m.tohum);
    kar.grup.position.set(m.x, m.y, m.z0);
    grup.add(kar.grup);
    return { ...m, z: m.z0 + (m.z1 - m.z0) * 0.4, hedef: m.z1, dur: 0, yon: 0, v: 0, kar };
  });

  return { grup, sahipler, musteriler };
}

export function pasajSistemiKur(ctx, { maxAniso = 4 } = {}) {
  const { sahne, zemin, etkilesim, d } = ctx;

  // 1) Dış mekân pasaj girişleri (çarşıda 3 bina cephesinde)
  const disGrup = new THREE.Group();
  disGrup.name = 'pasaj_girisleri';
  for (const g of PASAJ_GIRISLERI) {
    disGrup.add(disGirisKur(g, zemin, maxAniso));
  }
  sahne.add(disGrup);
  disGrup.updateMatrixWorld(true);
  disGrup.traverse((o) => { o.matrixAutoUpdate = false; });

  // 2) İç mekân grubu (y = -2000) — TEMBEL kurulum: ilk pasaja girişte kurulur (açılış hızlı!)
  let icGrup = null;
  let sahipler = [];
  let musteriler = [];
  function icHazirla() {
    if (icGrup) return icGrup;
    const kurulan = icMekanKur(maxAniso);
    icGrup = kurulan.grup;
    sahipler = kurulan.sahipler;
    musteriler = kurulan.musteriler;
    sahne.add(icGrup);
    return icGrup;
  }

  let icerde = false;
  let aktifPasaj = null;
  let oncekiSis = null;
  let gizlenenler = [];
  let zaman = 0;

  // İç mekân zemin / merdiven / 2. kat yüksekliği (yaya kipi dünya koordinatında yürür)
  function yuzeyY(wx, wz, mevcutY) {
    const ly = mevcutY - IC_Y;
    // Ortadaki merdiven (X: -1.35..+1.35, Z: -4.5 → -10.7)
    if (Math.abs(wx) <= 1.35 && wz <= -4.3 && wz >= -10.9) {
      const t = Math.max(0, Math.min(1, (-4.5 - wz) / 6.2));
      return IC_Y + t * 4.04;
    }
    // İkinci kat galeri döşemesi (üst kattaysa)
    if (ly > 2.3) {
      const galeriMi = Math.abs(wx) >= 3.05 || wz <= -10.5 || wz >= 11.4;
      if (galeriMi) return IC_Y + 4.04;
    }
    return IC_Y;
  }

  // İç mekân çarpışması: koridor, vitrinler, korkuluk, merdiven, sütun, eşya, insanlar (oyuncu yarıçapı YR)
  const YR = 0.27;
  const ESYA = [ // zemin kat: x, z, yarı en (x), yarı boy (z)
    [0, 6.2, 0.7, 1.1], [2.75, -3.1, 0.38, 0.7], [2.75, -6.3, 0.38, 0.7], [3.06, 1.08, 0.24, 0.62], [-3.1, -5.3, 0.15, 0.96], // ada vitrini, iki çay masası ve taburesi, kilim ruloları, askılık
  ];
  const kisi = (k, wx, wz) => Math.hypot(k.x - wx, k.z - wz) < 0.25 + YR;
  function carpti(wx, wz, mevcutY) {
    const ly = mevcutY - IC_Y, ax = Math.abs(wx), ust = ly > 2.3;
    // Dış sınırlar
    if (wz > 16.4 || wz < -16.4) return true;
    if (ax < 3.53 + YR && ax > 3.17 - YR) for (const sz of [-10.7, -3.2, 4.2, 11.6]) if (Math.abs(wz - sz) < 0.18 + YR) return true; // sütunlar iki katta da
    for (const s of sahipler) if (s.y > 2 === ust && kisi(s, wx, wz)) return true;
    // yürüyen müşteri: yalnız yaklaşırken durdurur (üstüne gelirse oyuncu sıkışmaz)
    const o = ctx.kip?.konum?.();
    for (const m of musteriler) if (m.y > 2 === ust && kisi(m, wx, wz) && (!o || Math.hypot(m.x - wx, m.z - wz) < Math.hypot(m.x - o.x, m.z - o.z))) return true;
    if (ust) {
      if (ax > 4.12) return true; // vitrinler
      // Ortadaki açık galeri boşluğuna düşmeyi engelle (korkuluk)
      const kopru = wz <= -11.0 || wz >= 11.9;
      const merdiven = ax <= 1.25 && wz <= -4.3 && wz >= -11.1;
      const yanKoridor = ax >= 3.5;
      return !kopru && !merdiven && !yanKoridor;
    }
    // Zemin katta: vitrin camlarına ve dükkân içlerine girme (koridor X: -3.6..+3.6)
    if (ax > 3.55) return true;
    if (wz < -5.2 && wz > -11.0 && ax < 1.65) { // merdivenin yanları ve arkası: basamak ayağın çok üstündeyse duvardır
      if (ax > 1.25 || Math.min(1, (-4.5 - wz) / 6.2) * 4.04 > ly + 0.9) return true;
    }
    for (const [ex, ez, hx, hz] of ESYA) if (Math.abs(wx - ex) < hx + YR && Math.abs(wz - ez) < hz + YR) return true;
    return false;
  }

  // hava.js kar ve yağmuru her karede yeniden görünür yapar; iç mekânda çizim katmanı kapatılır
  const yagisGizle = (gizli) => { for (const ad of ['hava_kar', 'hava_yagmur']) sahne.getObjectByName(ad)?.layers[gizli ? 'disable' : 'enable'](0); };

  function gir(pasaj) {
    if (icerde) return;
    icHazirla();
    icerde = true;
    aktifPasaj = pasaj;

    // Dış dünyayı gizle, yalnız iç mekân ve yaya karakteri görünsün
    gizlenenler = [];
    for (const ch of sahne.children) {
      if (ch === icGrup || ch === ctx.yaya?.karakter?.grup) continue;
      if (ch.visible) {
        ch.visible = false;
        gizlenenler.push(ch);
      }
    }
    yagisGizle(true);
    icGrup.visible = true;
    oncekiSis = sahne.fog;
    sahne.fog = null;

    // Oyuncuyu pasaj kapısının hemen önüne yerleştir (içeriye -Z yönüne bakar)
    ctx.kip.gec('yaya', { x: 0, z: 14.8, yon: Math.PI, y: IC_Y });
    ctx.hud.ipucuAyarla(
      `<b>${pasaj.ad}</b> · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> gez · <kbd>Shift</kbd> koş · <kbd>Fare</kbd> kamera<br>` +
      '<kbd>F</kbd> kapıdan sokağa çık · <kbd>M</kbd> ses',
    );
  }

  function cik() {
    if (!icerde) return;
    icerde = false;
    yagisGizle(false);
    icGrup.visible = false;
    for (const ch of gizlenenler) ch.visible = true;
    gizlenenler = [];
    if (oncekiSis !== null) sahne.fog = oncekiSis;
    ctx.ses.ugultuGuncelle(false);

    const g = aktifPasaj ?? PASAJ_GIRISLERI[0];
    aktifPasaj = null;
    const sx = g.x + g.nx * 2.6;
    const sz = g.z + g.nz * 2.6;
    ctx.kip.gec('yaya', { x: sx, z: sz, yon: Math.atan2(g.nx, g.nz) });
  }

  // İç mekân dünya haritasında (0, 0)'da, yani İshak Paşa Sarayı'nın altında durur: içerideyken yalnız çıkış kapısı sorulur
  if (etkilesim?.enYakin) {
    const eski = etkilesim.enYakin.bind(etkilesim);
    etkilesim.enYakin = (c, x, z) => { const e = eski(c, x, z); return !icerde || e?.id === 'pasaj-cik' ? e : Math.hypot(x, z - 16) <= 3.5 ? cikis : null; };
  }
  // Etkileşimler: 3 dış giriş + 1 iç çıkış kapısı
  for (const g of PASAJ_GIRISLERI) {
    etkilesim.ekle({
      id: `pasaj-gir-${g.id}`,
      x: g.x + g.nx * 1.6,
      z: g.z + g.nz * 1.6,
      r: 5.5,
      yazi: `F · Pasaja gir (${g.ad})`,
      kosul: (c) => !icerde && c.kip.aktifAd === 'yaya',
      eylem: () => gir(g),
    });
  }
  const cikis = {
    id: 'pasaj-cik',
    x: 0,
    z: 16.0,
    r: 3.5,
    yazi: 'F · Çık',
    kosul: () => icerde,
    eylem: () => cik(),
  };
  etkilesim.ekle(cikis);

  function guncelle(dt) {
    ctx.ses.ugultuGuncelle(icerde);
    if (!icerde) return;
    zaman += dt;
    for (const s of sahipler) {
      s.kar.animasyon(dt, { hiz: 0, elSalla: Math.sin(zaman * 0.9 + s.faz) > 0.45 });
    }
    const o = ctx.kip?.konum?.(), oyuncuUst = o && o.y - IC_Y > 2.3;
    for (const m of musteriler) { // vitrin boyunca yürür, uçta durup bakar, önündeki oyuncuyu bekler
      const y = Math.sign(m.hedef - m.z) || 1, on = o && m.y > 2 === oyuncuUst && Math.abs(o.x - m.x) < 0.6 && (o.z - m.z) * y > 0 && (o.z - m.z) * y < 1.1;
      let hv = 0;
      if (m.dur > 0) { m.dur -= dt; if (m.dur <= 0) m.hedef = m.hedef === m.z1 ? m.z0 : m.z1; }
      else if (Math.abs(m.hedef - m.z) < 0.05) m.dur = 2.5 + (m.tohum % 5) * 0.6;
      else if (!on) hv = m.hiz;
      m.v += Math.max(-3 * dt, Math.min(2 * dt, hv - m.v)); if (on) m.v = 0;
      if (m.dur <= 0) m.z += Math.sign(m.hedef - m.z) * Math.min(Math.abs(m.hedef - m.z), m.v * dt);
      const hy = m.dur > 0 ? (m.x < 0 ? -Math.PI / 2 : Math.PI / 2) : m.hedef > m.z ? 0 : Math.PI, f = Math.atan2(Math.sin(hy - m.yon), Math.cos(hy - m.yon));
      m.yon += Math.max(-4 * dt, Math.min(4 * dt, f));
      m.kar.grup.position.set(m.x, m.y, m.z); m.kar.grup.rotation.y = m.yon;
      m.kar.animasyon(dt, { hiz: m.dur > 0 ? 0 : m.v });
    }
  }

  return {
    get icerde() { return icerde; },
    get giris() { const g = aktifPasaj ?? PASAJ_GIRISLERI[0]; return { x: g.x, z: g.z }; }, // içerideyken haritada görülecek yer: girilen kapı
    get icGrup() { return icHazirla(); },
    disGrup,
    icHazirla,
    yuzeyY,
    carpti,
    gir,
    cik,
    guncelle,
  };
}
