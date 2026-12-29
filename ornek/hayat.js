// Gündelik Doğubayazıt hayatı (kodla):
//   - Akaryakıt istasyonu (gerçek konum -4089, -3100; yakıt doldurma)
//   - Çarşı çay ocağı, simit arabası (fırın/simitçi), bakkal (F ile alışveriş)
//   - Ağrı Caddesi trafik ışıkları (kırmızı/sarı/yeşil döngüsü) ve beyaz yaya geçitleri
//   - Dolmuş durakları ve hatta gidip gelen beyaz dolmuş minibüsleri
//   - Sokak kedileri ve köpekleri (çarşı ve kaldırımlarda)
//   - Kasaba kenarında yolu kesen çobanlı koyun sürüsü + işaretli park cepleri
// Eşyalar sokak-esya.js'te örülür (her biri tek geometri + varsa cam), hayvanlar koy-hayvan.js'te (hepsi tek çizim), dolmuşlar
// arac-kalabalik.js'te (kasaba trafiğiyle aynı minibüs) çizilir.
import { ILCE_AD, ilceListe, ilceYer } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { AYAR, yenidenOrnekle } from './sahne.js';
import { karakterOlustur } from './karakter.js';
import { tabelaMesh } from './tabela.js';
import { aracKalabalikKur, kalabalikOlcu } from './arac-kalabalik.js';
import { aracOturt, gorunenYuzey } from './teker-temas.js'; // dört tekerin altındaki görünen yüzeyden duruş
import { kilitMi, uzaklasir } from './trafik-kilit.js';
import { benzinlikCiz, cayOcagiCiz, durakCiz, esyaGeo, manavCiz, simitArabasiCiz, trafikDirekCiz } from './sokak-esya.js';
import { yuzey } from './makine-orgu.js';
import { inceEngelEkle } from './ince-engel.js';

export const AKARYAKIT_YER = ilceYer('akaryakit') ?? { x: -4089.2, z: -3099.8 };

function mat(tur, renk, ek = {}) {
  const oz = { color: renk, ...ek };
  return AYAR.malzeme?.(tur, oz, THREE) ?? new THREE.MeshLambertMaterial(oz);
}

// Köşe renkli eşya ağı (ve varsa cam yüzleri): ortak iki malzeme
let ortak = null;
const boyali = () => (ortak ??= { boya: mat('bina', '#ffffff', { vertexColors: true }), cam: mat('bina', '#b8d7e8', { transparent: true, opacity: 0.3, depthWrite: false }) });
function esya(ust, ciz, ad, camli = false) {
  const m = new THREE.Mesh(esyaGeo((o) => ciz(o), !!AYAR.mobil), boyali().boya);
  m.name = ad; m.castShadow = m.receiveShadow = true; ust.add(m);
  if (camli) { const c = new THREE.Mesh(esyaGeo((o) => ciz(o, true)), boyali().cam); c.name = ad + '_cam'; c.renderOrder = 2; ust.add(c); }
  return m;
}

// Eşyanın katı parçaları: grubun yerel uzayında [orta x, orta z, yarı en, yarı boy]; yaya da araba da içinden geçmez
function kati(zemin, g, kutular) {
  const { x, z } = g.position, yon = g.rotation.y, c = Math.cos(yon), s = Math.sin(yon);
  inceEngelEkle(zemin, { kutu: kutular.map(([a, b, en, boy]) => [x + a * c + b * s, z - a * s + b * c, yon, en, boy]) });
}

// 1) Akaryakıt istasyonu (kanopi, 2 pompa adası, market kulübesi, "AKARYAKIT" tabelası)
function akaryakitKur(zemin, maxAniso, yuk = 0) {
  const g = new THREE.Group();
  const { x: cx, z: cz } = AKARYAKIT_YER;
  const cy = zemin.y(cx, cz) + yuk;
  g.position.set(cx, cy, cz);
  g.rotation.y = AKARYAKIT_YER.yon ?? 0.25;

  esya(g, benzinlikCiz, 'benzinlik', true); // beton ada, 4 sütun, kanopi, 2 pompa, camlı ofis
  kati(zemin, g, [...[-4.8, 4.8].flatMap((a) => [-3.2, 3.2].map((b) => [a, b, 0.32, 0.32])), [-2.4, 0, 0.55, 1.3], [2.4, 0, 0.55, 1.3], [0, -7.2, 2.7, 1.75]]);

  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({ x: 0, y: 5.3, z: 5.08, nx: 0, nz: 1, en: 6.2, boy: 0.8, yazi: 'AKARYAKIT · 7/24', renk: '#c22e24', yaziRenk: '#ffffff' }, maxAniso);
    if (tab) g.add(tab);
  }
  return g;
}

// 2) Çarşı gündelik esnaf noktaları: Çay ocağı, Simit arabası (fırın/simitçi), Bakkal
function esnafKur(zemin, maxAniso) {
  const g = new THREE.Group();
  // a) Çay ocağı (-3930, -2840): semaver + 2 alçak masa + hasır tabureler
  const cay = ilceYer('cay') ?? { x: -3930, z: -2840 };
  const cy = zemin.yuzeyY ? zemin.yuzeyY(cay.x, cay.z) : zemin.y(cay.x, cay.z);
  const cg = new THREE.Group();
  cg.position.set(cay.x, cy, cay.z);
  esya(cg, cayOcagiCiz, 'cay_ocagi'); kati(zemin, cg, [[0, 0, 0.9, 0.4], [1.75, 0.75, 0.45, 0.45], [2.75, -0.45, 0.45, 0.45]]);
  g.add(cg);

  // b) Simit arabası / Fırın (-3995, -2888): klasik kırmızı camlı simit arabası + altın simitler
  const sim = ilceYer('simit') ?? { x: -3995, z: -2888 };
  const sy = zemin.yuzeyY ? zemin.yuzeyY(sim.x, sim.z) : zemin.y(sim.x, sim.z);
  const sg = new THREE.Group();
  sg.position.set(sim.x, sy, sim.z);
  sg.rotation.y = 0.65;
  esya(sg, simitArabasiCiz, 'simit_arabasi', true); kati(zemin, sg, [[-0.1, 0, 0.85, 0.5]]);
  g.add(sg);

  // c) Bakkal manav tezgâhı (-4045, -2925): meyve/sebze kasaları + tente
  const bak = ilceYer('bakkal') ?? { x: -4045, z: -2925 };
  const by = zemin.yuzeyY ? zemin.yuzeyY(bak.x, bak.z) : zemin.y(bak.x, bak.z);
  const bg = new THREE.Group();
  bg.position.set(bak.x, by, bak.z);
  bg.rotation.y = -0.6;
  esya(bg, (o) => { manavCiz(o, { en: 2.8, tente: true }); o.kutu(yuzey('#d9d6cc', 0.6, 0, 0), 2.7, 0.54, 0.04, [0, 2.5, 0.915]); }, 'manav'); // tentenin önünde tabela tahtası
  kati(zemin, bg, [[0.25, 0, 1.7, 0.5]]);
  if (typeof document !== 'undefined') {
    const tab = tabelaMesh({ x: 0, y: 2.5, z: 0.945, nx: 0, nz: 1, en: 2.6, boy: 0.46, yazi: 'BAKKAL · MANAV', renk: '#266b3f', yaziRenk: '#ffffff' }, maxAniso);
    if (tab) bg.add(tab);
  }
  g.add(bg);

  return { grup: g, noktalar: { cay, sim, bak } };
}

// 3) Ağrı Caddesi trafik ışıkları + beyaz yaya geçitleri
function trafikIsiklariKur(zemin) {
  const g = new THREE.Group();
  const cizgiM = new THREE.MeshBasicMaterial({ color: '#f3efe6', polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: -6 });
  cizgiM.userData.outlineParameters = { visible: false };

  const duz = yuzey('#ffffff', 0.6, 0, 0), daire = new THREE.CircleGeometry(0.13, 14);
  const seritGeo = esyaGeo((o) => { const p = new THREE.PlaneGeometry(0.55, 3.2).rotateX(-Math.PI / 2); for (let i = -3; i <= 3; i++) o.geo(duz, p, [i * 1.15, 0, 0]); });
  const lambaGeo = [0.35, 0, -0.35].map((y) => esyaGeo((o) => { o.geo(duz, daire, [-1.9, 4.95 + y, 0.17]); o.geo(duz, daire, [0, 3.0 + y * 0.72, 0.264], [0.72, 0.72, 0.72]); })); // konsoldaki büyük, direkteki küçük başlık

  const kavsaklar = ilceListe('kavsaklar') ?? [
    { x: -4289, z: -3115, yon: 1.42, faz: 0 },
    { x: -3971, z: -2722, yon: 0.75, faz: 8 },
  ];

  const isiklar = kavsaklar.map((k) => {
    const y = zemin.yuzeyY ? zemin.yuzeyY(k.x, k.z) : zemin.y(k.x, k.z);
    // Beyaz yaya geçidi şeritleri
    const s = Math.sin(k.yon), c = Math.cos(k.yon);
    const serit = new THREE.Mesh(seritGeo, cizgiM);
    serit.position.set(k.x, y + 0.08, k.z);
    serit.rotation.y = k.yon;
    g.add(serit);
    // Trafik ışığı direği + 3 lamba (kırmızı, sarı, yeşil)
    const dx = k.x + c * 5.2, dz = k.z - s * 5.2, dy = zemin.y(dx, dz);
    const dg = new THREE.Group();
    dg.position.set(dx, dy, dz);
    dg.rotation.y = k.yon + Math.PI;
    esya(dg, trafikDirekCiz, 'trafik_isigi'); kati(zemin, dg, [[0, 0, 0.3, 0.3]]);

    const rM = new THREE.MeshBasicMaterial({ color: '#451212' });
    const yM = new THREE.MeshBasicMaterial({ color: '#473c10' });
    const gM = new THREE.MeshBasicMaterial({ color: '#11421d' });
    [rM, yM, gM].forEach((m, i) => dg.add(new THREE.Mesh(lambaGeo[i], m)));
    g.add(dg);
    return { ...k, rM, yM, gM, durum: 'yesil' };
  });

  function guncelle(zamanSn) {
    for (const is of isiklar) {
      const t = (zamanSn + is.faz) % 24;
      is.durum = t < 11 ? 'yesil' : t < 13.5 ? 'sari' : 'kirmizi';
      is.rM.color.set(is.durum === 'kirmizi' ? '#ff2a22' : '#3a1414');
      is.yM.color.set(is.durum === 'sari' ? '#ffd026' : '#3d3310');
      is.gM.color.set(is.durum === 'yesil' ? '#24e65b' : '#11381b');
    }
  }
  return { grup: g, isiklar, guncelle };
}

// 4) Dolmuş durakları + hatta çalışan beyaz dolmuş minibüsleri
export function dolmusSistemiKur(sehir, zemin, maxAniso) {
  const g = new THREE.Group();
  const duraklar = ilceListe('duraklar') ?? [
    // İshak Paşa Sarayı yolunun kaldırımında (kaldırımsız yerde yol kenarında), yüzü yola dönük
    { ad: 'Ağrı Cd. Durağı',     x: -4269.2, z: -3096.5, yon: -0.645 },
    { ad: 'Çarşı Durağı',        x: -3806, z: -2733.5, yon: 2.458 },
    { ad: 'Mahalle Durağı',      x: -3323.7, z: -2379.1, yon: 2.52 },
    { ad: 'Saray Yolu Durağı',   x: -2607.4, z: -1760.3, yon: 2.414 },
  ];

  for (const d of duraklar) {
    const dg = new THREE.Group();
    const y = zemin.yuzeyY?.(d.x, d.z) ?? zemin.y(d.x, d.z); // kaldırımdaysa kaldırımın üstü
    dg.position.set(d.x, y, d.z);
    dg.rotation.y = d.yon;
    esya(dg, (o, cam) => { durakCiz(o, cam); if (!cam) o.kutu(yuzey('#1f5fa8', 0.6, 0, 0), 2.3, 0.48, 0.05, [0, 2.68, 0.84]); }, 'durak', true); // saçağın üstünde tabela tahtası
    kati(zemin, dg, [[0, -0.45, 1.6, 0.33], [-1.95, 0.1, 0.25, 0.25]]); // arka cam ve bank; önünde, saçağın altında beklenir
    if (typeof document !== 'undefined') {
      const tab = tabelaMesh({ x: 0, y: 2.68, z: 0.875, nx: 0, nz: 1, en: 2.2, boy: 0.42, yazi: 'DOLMUŞ DURAĞI', renk: '#1e5a9e', yaziRenk: '#ffffff' }, maxAniso);
      if (tab) dg.add(tab);
    }
    g.add(dg);
  }

  // Hat: İshak Paşa Sarayı yolu ana parçası (-4289,-3115 ↔ -2591,-1754)
  const yol = sehir.yollar.find((r) => r.s === 'ana' && r.ad && /saray/i.test(r.ad) && Math.hypot(r.p[0] + 2591, r.p[1] + 1754) < 500);
  const hatIlce = ilceListe('hat'), hatPts = hatIlce ? (hatIlce.length ? yenidenOrnekle(hatIlce, 6) : []) : yol ? yenidenOrnekle(yol.p, 6) : duraklar.map((d) => [d.x, d.z, 0]);

  // Hat boyunca uzunluk (m): dolmuş zamana göre (dt) bu çizgide ilerler. Eskiden her karede bir nokta (6 m) atlıyordu:
  // hızı kare hızına bağlıydı (60 kare/sn'de ~1300 km/sa), önündeki oyuncunun içinden geçiyordu.
  const hatUz = [0];
  for (let i = 1; i < hatPts.length; i++) hatUz.push(hatUz[i - 1] + Math.hypot(hatPts[i][0] - hatPts[i - 1][0], hatPts[i][1] - hatPts[i - 1][1]));
  const HAT_L = hatUz[hatUz.length - 1] || 0;
  // her durağın hat üstündeki yeri (hatta 15 m'den uzak durak sayılmaz)
  const durakS = [];
  for (const d of duraklar) {
    let en = -1, enD = 15;
    for (let i = 0; i < hatPts.length; i++) { const m = Math.hypot(hatPts[i][0] - d.x, hatPts[i][1] - d.z); if (m < enD) { enD = m; en = i; } }
    if (en >= 0) durakS.push(hatUz[en]);
  }
  const VMAX = 11, IVME = 1.6, FREN = 2.4, SERIT = 1.6; // m/sn (~40 km/sa), m/sn², sağ şerit kaydırması (m)

  const dolmuslar = [0.15, 0.55, 0.85].map((oran, idx) => {
    const model = new THREE.Object3D(); model.rotation.order = 'YXZ'; // yalnız konum ve duruş; çizimi kalabalık yapar
    const kayit = { tur: 'minibus', renk: new THREE.Color(['#f2f1ed', '#eceae4', '#f4f4f2'][idx]), m: model.matrix, durum: [0, 0, 0, 0.2 + idx * 0.27], gizli: false };
    return { model, kayit, s: oran * HAT_L, yon: idx % 2 ? -1 : 1, v: VMAX * 0.6, bekle: 0, sonDurak: -1, aci: null, egim: 0 };
  });
  const { R: TEKER, aks: AKS } = kalabalikOlcu('minibus'), gorunen = gorunenYuzey(zemin), _o = {}, kalabalik = aracKalabalikKur(dolmuslar.map((d) => d.kayit), { mobil: !!AYAR.mobil, ad: 'dolmus', hareketli: true });
  if (kalabalik) g.add(kalabalik.grup);

  // hattın s noktasında konum ve gidiş yönü (yon: +1 hattın sonuna doğru, -1 başına doğru)
  function nokta(s, yon) {
    let i = 0;
    while (i < hatUz.length - 2 && hatUz[i + 1] < s) i++;
    const p0 = hatPts[i], p1 = hatPts[i + 1] ?? p0, L = (hatUz[i + 1] ?? 0) - hatUz[i] || 1, t = Math.min(1, Math.max(0, (s - hatUz[i]) / L));
    const fx = ((p1[0] - p0[0]) / L) * yon, fz = ((p1[1] - p0[1]) / L) * yon;
    return { x: p0[0] + (p1[0] - p0[0]) * t, z: p0[1] + (p1[1] - p0[1]) * t, fx, fz };
  }

  function yerlestir(dm, dt) {
    const n = nokta(dm.s, dm.yon);
    const x = n.x - n.fz * SERIT, z = n.z + n.fx * SERIT; // gidiş yönünün sağı
    const hedef = Math.atan2(n.fx, n.fz);
    if (dm.aci === null) dm.aci = hedef;
    dm.aci += Math.atan2(Math.sin(hedef - dm.aci), Math.cos(hedef - dm.aci)) * Math.min(1, dt * 5); // köşelerde yumuşak dönüş
    // dört teker yere oturur (yokuşta burnu kalkar, yan eğimde yatar); ön teker dönüşe kırılır, frende stop yanar
    aracOturt(gorunen, x, z, dm.aci, AKS[0], AKS[1], 0.72, _o); const D = dm.kayit.durum;
    dm.model.position.set(x, _o.y, z); dm.model.rotation.set(-_o.egim, dm.aci, _o.yatis); dm.model.updateMatrix();
    D[0] = (D[0] + (dm.v * dt) / TEKER) % (Math.PI * 2); D[1] = Math.max(-0.5, Math.min(0.5, Math.atan2(Math.sin(hedef - dm.aci), Math.cos(hedef - dm.aci)) * 1.5)); D[2] = dm.v < 0.1 || dm.fren ? 2 : 0;
    return { x, z, fx: n.fx, fz: n.fz };
  }

  function guncelle(dt, oyuncu) {
    const kasabada = zemin.yakin.icinde(oyuncu.x, oyuncu.z, 100);
    g.visible = kasabada;
    if (!kasabada || hatPts.length < 2 || HAT_L < 10) return;
    for (const dm of dolmuslar) {
      if (dm.bekle > 0) { dm.bekle -= dt; dm.v = 0; yerlestir(dm, dt); continue; }
      // öndeki ilk durak (az önce beklenen hariç) ya da hattın sonu: oraya yavaşlayarak yanaşır
      let dDur = dm.yon > 0 ? HAT_L - dm.s : dm.s, durak = -1;
      durakS.forEach((ds, i) => { const d = (ds - dm.s) * dm.yon; if (i !== dm.sonDurak && d > -0.5 && d < dDur) { dDur = Math.max(0, d); durak = i; } });
      let hedefV = Math.min(VMAX, Math.sqrt(2 * FREN * Math.max(0, dDur - 0.5)));
      // önünde (şeridinde, 30 m içinde) oyuncu ya da oyuncunun arabası varsa yumuşakça yavaşlar, merkezler arası 7,4 m kala
      // (araçlar arasında ~2 m) durur: içinden geçmez, çarpıp itmez
      const n = nokta(dm.s, dm.yon), mx = n.x - n.fz * SERIT, mz = n.z + n.fx * SERIT;
      const rx = oyuncu.x - mx, rz = oyuncu.z - mz, boy = rx * n.fx + rz * n.fz, yan = Math.abs(rx * n.fz - rz * n.fx);
      if (boy > 0 && boy < 30 && yan < 2.6) hedefV = Math.min(hedefV, Math.sqrt(2 * FREN * Math.max(0, boy - 7.4)));
      dm.fren = hedefV < dm.v - 0.05;
      dm.v = hedefV > dm.v ? Math.min(hedefV, dm.v + IVME * dt) : Math.max(hedefV, dm.v - FREN * 2 * dt);
      dm.s = Math.min(HAT_L, Math.max(0, dm.s + dm.v * dm.yon * dt));
      if ((dm.yon > 0 && dm.s >= HAT_L - 0.01) || (dm.yon < 0 && dm.s <= 0.01)) { dm.yon *= -1; dm.bekle = 2.5; dm.sonDurak = -1; dm.v = 0; } // hat sonu: geri döner
      else if (durak >= 0 && dDur < 1 && dm.v < 0.6) { dm.bekle = 2.5; dm.sonDurak = durak; } // durakta yolcu al/indir
      yerlestir(dm, dt);
    }
    kalabalik?.guncelle(oyuncu.x, oyuncu.z);
  }

  // dolmuş hattın oyuncuya en uzak, öbür dolmuşlardan ayrı yerine geçer
  function baskaYere(dm, x, z) {
    let en = dm.s, enD = -1;
    for (let s = 5; s < HAT_L - 5; s += 12) { if (dolmuslar.some((q) => q !== dm && Math.abs(q.s - s) < 15)) continue; const n = nokta(s, dm.yon), d = Math.hypot(n.x - x, n.z - z); if (d > enD) { enD = d; en = s; } }
    Object.assign(dm, { s: en, v: 0, bekle: 0, sonDurak: -1, aci: null });
  }
  // R ile yola dönülen yerdeki dolmuş gider (yola-don.js)
  function uzaklas(x, z) { for (const dm of dolmuslar) if (uzaklasir(dm.model.position, x, z, 3)) baskaYere(dm, x, z); }

  // oyuncunun arabası dolmuşa çarparsa içinden geçmez: dolmuşun kutusundan (6,1 × 2 m + araç payı) en kısa yoldan dışarı itilir. Dolmuşa doğru
  // giderken durur, yandan değince sürtünür, uzaklaşırken yavaşlamaz (trafik.js gibi)
  const degme = { d: 0 };
  function carpisma(surus, dt = 1 / 60) {
    for (const dm of dolmuslar) {
      if (dm.aci === null) continue;
      const p = dm.model.position, fx = Math.sin(dm.aci), fz = Math.cos(dm.aci);
      const rx = surus.x - p.x, rz = surus.z - p.z, boy = rx * fx + rz * fz, yan = rx * fz - rz * fx;
      const pb = 5.3 - Math.abs(boy), py = 2.0 - Math.abs(yan); // yarı boy 3,05 + ~2,25; yarı en 1,0 + ~1,0
      degme.d = Math.min(pb, py); const degdi = degme.d > 0;
      if (kilitMi(dm, degdi ? degme : null, surus.hiz, dt)) { baskaYere(dm, surus.x, surus.z); continue; } // birbirini kilitlediler: dolmuş gider
      if (!degdi) continue;
      const yanda = py < pb, k = (yanda ? yan : boy) < 0 ? -1 : 1, nx = (yanda ? fz : fx) * k, nz = (yanda ? -fx : fz) * k; // dolmuştan dışarı
      surus.x += nx * degme.d; surus.z += nz * degme.d;
      const onden = Math.sin(surus.yon) * nx + Math.cos(surus.yon) * nz; // 1: burun ya da kuyruk, 0: yan
      if (Math.abs(onden) <= 0.4) { surus.hiz *= Math.exp(-1.5 * dt); surus.yanalHiz = 0; } else if (onden * surus.hiz < 0) { surus.hiz = 0; surus.yanalHiz = 0; }
    }
  }

  return { grup: g, duraklar, guncelle, carpisma, uzaklas, dolmuslar };
}

// 5) Sokak kedileri, köpekleri ve kasaba kenarında yolu kesen çobanlı koyun sürüsü
export function hayvanlarKur(zemin, dizin) {
  const g = new THREE.Group();
  const R = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  const yer = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z)), dolu = (x, z) => !!dizin?.icinde?.(x, z) || !!zemin.engelMi?.(x, z);

  // Sokak kedileri (10) ve köpekleri (6) çarşıda: bir çember üstünde yürür, durur, koklar, çevresine bakar.
  // Çember bir binaya ya da duvara değiyorsa yakındaki boş yere kaydırılır.
  const canlilar = [];
  const KEDI = [[0xf0a050, 0], [0xb4b0aa, 0], [0xf4efe6, 0], [0x4a4541, 0], [0x2a2624, 1], [0xc9742c, 1]], KOPEK = [0xffffff, 0xd8b48c, 0x8a6a4c, 0xf2e6d2, 0x5c4a3c, 0xc09068]; // [renk, 1: alaca]
  for (let i = 0; i < 16; i++) {
    const sokakYer = ilceYer('sokakHayvani') ?? { x: -3960, z: -2860 }, kopek = i >= 10, ox = sokakYer.x + ((i * 53) % 240) - 120, oz = sokakYer.z + ((i * 37) % 190) - 95;
    let cx = ox, cz = oz, r = 3.5 + (i % 4) * 1.4;
    ara: for (let k = 0; k < 40; k++) {
      const a = k * 2.4, u = 2.2 * Math.sqrt(k), x = ox + Math.cos(a) * u, z = oz + Math.sin(a) * u, rr = k < 20 ? r : 2.4;
      for (let q = 0; q < 12; q++) if (dolu(x + Math.cos(q * 0.5236) * rr, z + Math.sin(q * 0.5236) * rr)) continue ara;
      cx = x; cz = z; r = rr; break;
    }
    canlilar.push({ tur: kopek ? 'sokakKopegi' : 'kedi', renk: kopek ? KOPEK[i - 10] : KEDI[i % KEDI.length][0], desen: kopek ? 0 : KEDI[i % KEDI.length][1], olcek: kopek ? 0.78 + R(i, 1) * 0.14 : 0.48 + R(i, 1) * 0.07,
      cx, cz, r, a: i * 1.1, hiz: kopek ? 0.95 : 0.6, v: 0, yuru: i % 3 > 0, sure: R(i, 2) * 6, n: i, faz: i * 1.7 });
  }

  // Kasaba kenarında İshak Paşa Sarayı yolunu kesen koyun sürüsü (18 koyun + çoban ve köpeği, -2720, -1855)
  const suruMerkez = ilceYer('suru') ?? { x: -2720, z: -1855 };
  const koyunlar = [];
  for (let i = 0; i < 18; i++) {
    const r = R(i, 7);
    koyunlar.push({ tur: 'koyun', renk: r < 0.55 ? 0xffffff : r < 0.75 ? 0xf0e4cc : r < 0.88 ? 0x64412f : 0x43302a, desen: 0, olcek: R(i, 8) < 0.16 ? 0.68 : 0.9 + R(i, 9) * 0.2,
      dx: ((i % 6) - 2.5) * 1.65 + (R(i, 3) - 0.5) * 0.8, dz: (Math.floor(i / 6) - 1) * 1.75 + (R(i, 4) - 0.5) * 0.7, faz: i * 0.7, x: suruMerkez.x, z: suruMerkez.z, yon: null, v: 0, n: i });
  }
  const suruKopegi = { tur: 'kopek', renk: 0xffffff, desen: 0, olcek: 1, yon: null, v: 0, n: 18, faz: 2, dx: 0, dz: 0 };

  // model dosyası gelince kurulur; hepsi tek çizim. Duruşlar: adım, otlama, boyun ve kuyruk (koy-hayvan.js gölgelendiricisi)
  let H3 = null, OTLA = {};
  const BOY = { koyun: [0.52, 0.36, 0.26], kopek: [0.85, 0.42, 0.32], sokakKopegi: [0.85, 0.42, 0.32], kedi: [0.66, 0.4, 0.24] }; // [adım boyu, bacak açısı, ayak arası yarısı]
  if (typeof document !== 'undefined') import('./koy-hayvan.js').then(async (M) => {
    await M.ciftlikYukle();
    H3 = M.ciftlikKur(THREE, { mobil: !!AYAR.mobil, adet: { kedi: 10, sokakKopegi: 6, koyun: 18, kopek: 1 } });
    for (const t in BOY) OTLA[t] = M.otlaAcisi(t);
    for (const c of [...canlilar, ...koyunlar, suruKopegi]) { c.id = H3.ekle(c.tur, { renk: c.renk, desen: c.desen, tohum: R(c.n, 5) }); Object.assign(c, { evre: R(c.n, 6), adim: 0, ot: 0, eg: 0, y: null, gor: true }); }
    H3.ag.name = 'sokak_hayvanlari'; H3.bitir(); g.add(H3.ag);
  }).catch((h) => console.warn('sokak hayvanları kurulamadı', h));
  const goster = (c, v) => { if (c.gor !== v) { c.gor = v; H3.goster(c.id, v); } };
  function durus(c, dt, mes, ot = 0, boyun = 0, kuyruk = 0) {
    const [adimBoyu, A, u] = BOY[c.tur], o = (c.ot += (ot - c.ot) * Math.min(1, dt * 2.6)), O = OTLA[c.tur], y = yer(c.x, c.z), a = O.a * o * o * (3 - 2 * o);
    c.y = c.y === null || Math.abs(y - c.y) > 1 ? y : c.y + (y - c.y) * Math.min(1, dt * 12); // bordürde sıçramasın
    c.evre += (c.v * dt) / (adimBoyu * c.olcek); c.adim += ((c.v > 0.05 ? A * Math.min(1.25, 0.72 + c.v / (adimBoyu * 3)) : 0) - c.adim) * Math.min(1, dt * 7);
    if (mes < 45) { const k = u * c.olcek, sx = Math.sin(c.yon) * k, sz = Math.cos(c.yon) * k; c.eg += (Math.max(-0.35, Math.min(0.35, Math.atan2(yer(c.x - sx, c.z - sz) - yer(c.x + sx, c.z + sz), 2 * k))) - c.eg) * Math.min(1, dt * 8); }
    H3.kademe(c.id, c.tur === 'kedi' ? mes * 1.8 : mes);
    H3.yaz(c.id, c.x, c.y, c.z, c.yon, c.eg, 0, c.olcek, c.evre, c.adim, a + boyun, O.bas * a, O.egik * o, kuyruk);
  }
  // Çoban (karakter.js + değnek)
  const coban = karakterOlustur(888);
  const degnek = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 1.65, 7), mat('bina', '#6b492c'));
  degnek.position.set(-0.34, 0.85, 0.18);
  coban.grup.add(degnek);
  g.add(coban.grup);

  let t = 0;
  function guncelle(dt, oyuncu, surus, arabaEtkin) {
    t += dt;
    // Sokak kedileri ve köpekleri (yalnız yakında görünür)
    let var_ = false;
    if (H3) for (const c of canlilar) {
      const mes = Math.hypot(c.cx - oyuncu.x, c.cz - oyuncu.z), gor = mes < 110;
      goster(c, gor); if (!gor) continue; var_ = true;
      if ((c.sure -= dt) <= 0) { c.yuru = !c.yuru; const q = R(c.n, ++c.faz); c.sure = c.yuru ? 5 + q * 8 : 3 + q * 6; c.kokla = q < 0.45; }
      c.v += ((c.yuru ? c.hiz : 0) - c.v) * Math.min(1, dt * 2.5);
      c.a += (c.v / c.r) * dt; c.x = c.cx + Math.cos(c.a) * c.r; c.z = c.cz + Math.sin(c.a) * c.r; c.yon = Math.atan2(-Math.sin(c.a), Math.cos(c.a));
      durus(c, dt, mes, !c.yuru && c.kokla ? 1 : 0, c.yuru ? 0 : 0.12 * Math.sin(t * 0.7 + c.n), 0.3 * Math.sin(t * (c.tur === 'kedi' ? 1.1 : 4) + c.n) * (c.tur === 'kedi' || !c.yuru ? 1 : 0.4));
    }

    // Koyun sürüsü yolu enine kesip geri döner (araba yaklaşınca durdurur!)
    const suruMes = Math.hypot(suruMerkez.x - oyuncu.x, suruMerkez.z - oyuncu.z);
    const gor = suruMes < 280;
    coban.grup.visible = gor;
    if (H3) { for (const k of koyunlar) goster(k, gor); goster(suruKopegi, gor); H3.ag.visible = gor || var_; if (var_ && !gor) H3.bitir(); }
    if (!gor) return;

    const salinim = Math.sin(t * 0.12) * 16; // yolun iki yakası arasında yavaş geçiş
    const nx = -0.62, nz = 0.78;             // yola dik geçiş ekseni
    const yon = Math.cos(t * 0.12) >= 0 ? Math.atan2(nx, nz) : Math.atan2(-nx, -nz);

    let yolKesildi = false;
    const suruHiz = Math.abs(Math.cos(t * 0.12)) * 16 * 0.12, don = (k, h) => { if (k.yon === null || k.yon === undefined) k.yon = h; k.yon += Math.atan2(Math.sin(h - k.yon), Math.cos(h - k.yon)) * Math.min(1, dt * (0.6 + 0.5 * suruHiz)); };
    for (const k of koyunlar) {
      const sal = Math.sin(t * 0.5 + k.faz * 2.3) * 0.35; // sürü içinde ileri geri oynar
      k.x = suruMerkez.x + nx * (salinim + sal) + k.dx;
      k.z = suruMerkez.z + nz * (salinim + sal) + k.dz;
      if (H3) { don(k, yon + Math.sin(t * 0.4 + k.faz) * 0.16); k.v = suruHiz; durus(k, dt, Math.hypot(k.x - oyuncu.x, k.z - oyuncu.z), suruHiz < 0.45 && k.n % 3 ? 1 : 0, 0.05 * Math.sin(t * 1.7 + k.faz), 0.12 * Math.sin(t * 5 + k.faz)); }
      if (arabaEtkin && surus && Math.hypot(k.x - surus.x, k.z - surus.z) < 4.8 && ((k.x - surus.x) * Math.sin(surus.yon) + (k.z - surus.z) * Math.cos(surus.yon)) * surus.hiz > 0) yolKesildi = true; // yalnız gittiği yöndeki koyun: geri çıkabilir
    }
    const cx = suruMerkez.x + nx * (salinim - 5.5), cz = suruMerkez.z + nz * (salinim - 5.5);
    coban.grup.position.set(cx, zemin.yuzeyY ? zemin.yuzeyY(cx, cz) : zemin.y(cx, cz), cz);
    coban.grup.rotation.y = yon;
    coban.animasyon(dt, { hiz: Math.min(1.4, suruHiz) });
    if (H3) { // çoban köpeği sürünün yanında
      const q = suruKopegi; q.x = suruMerkez.x + nx * salinim + nz * 6.6; q.z = suruMerkez.z + nz * salinim - nx * 6.6; don(q, yon); q.v = suruHiz;
      durus(q, dt, Math.hypot(q.x - oyuncu.x, q.z - oyuncu.z), 0, 0.08 * Math.sin(t * 0.6), 0.2 * Math.sin(t * 3)); H3.bitir();
    }

    // Koyunlar arabanın önündeyse araba yumuşakça durur (koyunlara çarpmaz!)
    if (yolKesildi && surus) {
      surus.hiz *= Math.exp(-10 * dt);
      if (Math.abs(surus.hiz) < 0.3) surus.hiz = 0;
    }
  }

  return { grup: g, suruMerkez, guncelle };
}

// 6) İşaretli park cepleri (P levhası + beyaz park çizgisi)
function parkCepleriKur(zemin, maxAniso) {
  const g = new THREE.Group();
  const cepler = ilceListe('cepler') ?? [
    { ad: 'Çarşı Park Cebi', x: -3805, z: -2738, yon: 0.9 },
    { ad: 'Saray Park Cebi', x: 42,    z: 65,    yon: 0.4 },
  ];
  const direk = (o) => { const G = yuzey('#8d9398', 0.6, 0, 0); o.dikey(G, 0.035, 2.75, 8, 0, 1.375, 0); o.kutu(yuzey('#1e5a9e', 0.6, 0, 0), 0.7, 0.7, 0.03, [0, 2.35, 0.055], { pah: 0.012 }); };
  for (const c of cepler) {
    const y = zemin.y(c.x, c.z);
    esya(g, direk, 'park_levhasi').position.set(c.x + 2.4, y, c.z); inceEngelEkle(zemin, { daire: [[c.x + 2.4, c.z, 0.2]] });
    if (typeof document !== 'undefined') {
      const tab = tabelaMesh({ x: c.x + 2.4, y: y + 2.35, z: c.z + 0.08, nx: 0, nz: 1, en: 0.65, boy: 0.65, yazi: 'P', renk: '#1e5a9e', yaziRenk: '#ffffff' }, maxAniso);
      if (tab) g.add(tab);
    }
  }
  return { grup: g, cepler };
}

export function hayatKur(ctx, { sehir, maxAniso = 4, paraHarca = null, bildir = null } = {}) {
  const { sahne, zemin, etkilesim, d } = ctx;
  const grup = new THREE.Group();
  grup.name = 'gundelik_hayat';

  const akaryakit = akaryakitKur(zemin, maxAniso, sehir?.gobek ? 0.33 : 0); // gobek-veri.js ISTASYON_YUK: Doğubayazıt göbeğinin beton önü
  const esnaf = esnafKur(zemin, maxAniso);
  const isiklar = trafikIsiklariKur(zemin);
  const dolmus = dolmusSistemiKur(sehir, zemin, maxAniso);
  const hayvanlar = hayvanlarKur(zemin, d?.dizin);
  const park = parkCepleriKur(zemin, maxAniso);

  grup.add(akaryakit, esnaf.grup, isiklar.grup, dolmus.grup, hayvanlar.grup, park.grup);
  sahne.add(grup);

  // Parası yetmeyene satış yok (yeni oyun 0 ₺ ile başlar)
  const ode = (tl) => { if (!ctx.ekonomi?.harca) { paraHarca?.(tl); return true; } if (ctx.ekonomi.harca(tl)) return true; bildir?.(`Paran yetmiyor: ${tl} ₺ gerekli`); return false; };

  // Yakıt doldurma (araba veya yaya): parası az olana parası kadar, hiç olmayana yolda kalmayacak kadar
  const yakitTutar = (c) => { const p = ctx.ekonomi?.para?.() ?? Infinity; return p < 10 ? 0 : Math.min(p, Math.max(10, Math.round((100 - c.d.surus.yakit) * 1.5))); };
  etkilesim.ekle({
    id: 'yakit-doldur',
    x: AKARYAKIT_YER.x,
    z: AKARYAKIT_YER.z,
    r: 12,
    yazi: (c) => { const t = yakitTutar(c); return t ? `F · Yakıt doldur (${t} ₺)` : 'F · İstasyoncudan biraz benzin iste'; },
    one: (c) => (c.kip.aktifAd === 'arac' && c.d.surus.yakit < 90 ? 13 : 0), // arabadayken "Araçtan in"den önce gelir
    kosul: (c) => c.d.surus.yakit < ((ctx.ekonomi?.para?.() ?? 10) < 10 ? 20 : 98) && ((c.kip.aktifAd === 'arac' && Math.abs(c.d.surus.hiz) < 5.5) || (c.kip.aktifAd === 'yaya' && Math.hypot(c.d.surus.x - AKARYAKIT_YER.x, c.d.surus.z - AKARYAKIT_YER.z) < 16)), // yayayken araba da istasyonda olmalı
    eylem: (c) => {
      const s = c.d.surus, tutar = yakitTutar(c), tam = Math.max(10, Math.round((100 - s.yakit) * 1.5));
      if (tutar <= 0) { s.yakit = 20; bildir?.('Paran yok: istasyoncu biraz benzin verdi'); return; }
      if (!ode(tutar)) return;
      s.yakit = tutar >= tam ? 100 : Math.max(20, s.yakit + tutar / 1.5);
      bildir?.(tutar >= tam ? `Depo doldu (-${tutar} ₺)` : `Paran bu kadar benzine yetti (-${tutar} ₺)`);
    },
  });

  // Benzin yolda biterse araba orada kalmasın: yol yardımı bidonla yarım depo getirir; parası yetmeyene yoldan geçen biraz verir
  const YARDIM = 100;
  let yakitUyari = 0; // 1: azalıyor dendi, 2: bitti dendi
  etkilesim.ekle({
    id: 'yakit-getirt', x: (c) => c.d.surus.x, z: (c) => c.d.surus.z, r: 6,
    yazi: () => ((ctx.ekonomi?.para?.() ?? 0) >= YARDIM ? `F · Benzin bitti: yol yardımı çağır (${YARDIM} ₺)` : 'F · Benzin bitti: yoldan geçenden iste'),
    one: () => 1, // araba dururken "Araçtan in"den önce gelir
    kosul: (c) => c.d.surus.yakit <= 0.05 && c.kip.aktifAd === 'arac' && Math.abs(c.d.surus.hiz) < 5.5 && Math.hypot(c.d.surus.x - AKARYAKIT_YER.x, c.d.surus.z - AKARYAKIT_YER.z) > 12,
    eylem: (c) => {
      const parali = (ctx.ekonomi?.para?.() ?? 0) >= YARDIM;
      if (parali) ode(YARDIM);
      c.d.surus.yakit = parali ? 50 : 20;
      bildir?.(parali ? `Yol yardımı yarım depo benzin getirdi (-${YARDIM} ₺)` : 'Yoldan geçen biri biraz benzin verdi');
    },
  });
  function yakitBak(surus) {
    if (surus.yakit >= 15) { yakitUyari = 0; return; } // yeniden benzin alındı (yoldan geçen %20 verir): sonraki azalışta yine uyarır
    if (surus.yakit <= 0.05) { if (yakitUyari < 2) { yakitUyari = 2; bildir?.('Benzin bitti'); } return; }
    if (surus.yakit < 15 && yakitUyari < 1) {
      yakitUyari = 1;
      const m = Math.hypot(surus.x - AKARYAKIT_YER.x, surus.z - AKARYAKIT_YER.z);
      if (!ctx.surusEkran) bildir?.(`Benzin azalıyor: akaryakıt istasyonu ${m < 950 ? `${Math.round(m / 50) * 50} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`} uzakta`);
    }
  }

  // Çay ocağı, simitçi ve bakkal etkileşimleri
  etkilesim.ekle({
    id: 'cay-ic', x: esnaf.noktalar.cay.x, z: esnaf.noktalar.cay.z, r: 4.5,
    yazi: 'F · Çay iç (15 ₺)', kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: () => { if (ode(15)) bildir?.('Sıcak ' + ILCE_AD + ' çayı içtin! Dinçleştin.'); },
  });
  etkilesim.ekle({
    id: 'simit-al', x: esnaf.noktalar.sim.x, z: esnaf.noktalar.sim.z, r: 4.5,
    yazi: 'F · Sıcak simit al (20 ₺)', kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: () => { if (ode(20)) bildir?.('Çıtır sıcak simit aldın!'); },
  });
  etkilesim.ekle({
    id: 'bakkal-al', x: esnaf.noktalar.bak.x, z: esnaf.noktalar.bak.z, r: 4.5,
    yazi: 'F · Bakkaldan su & atıştırmalık (25 ₺)', kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: () => { if (ode(25)) bildir?.('Bakkaldan su ve atıştırmalık aldın!'); },
  });

  // İniş yeri: saçağın yanı (yüzü durağa dönük) ya da önü (yol boyunca bakar); yolda, duvarda, direkte olmayan ilki.
  // Kamera hiçbirinde saçağın arkasında kalmaz; arkası ağaçsız, direksiz olan yeğlenir.
  const inisYeri = (c, dur) => {
    const s = Math.sin(dur.yon), k = Math.cos(dur.yon), dolu = (x, z) => !!c.d.dizin.icinde(x, z) || !!zemin.engelMi?.(x, z), kot = zemin.yuzeyY?.(dur.x, dur.z) ?? 0;
    const yer = [[2.9, 0.4, -1], [-3.3, 0.85, 1], [0, 1.5, 1], [0, 2.2, 1]].map(([a, b, r]) => ({ x: dur.x + a * k + b * s, z: dur.z - a * s + b * k, yon: dur.yon + (r * Math.PI) / 2 }));
    const bos = yer.filter((q) => ![[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]].some(([a, b]) => dolu(q.x + a, q.z + b)) && !zemin.yolUstunde?.(q.x, q.z) && Math.abs((zemin.yuzeyY?.(q.x, q.z) ?? kot) - kot) < 0.4);
    const acik = (q) => [1.5, 2.5, 3.5, 4.5, 5.5].every((m) => [-0.9, 0, 0.9].every((w) => !dolu(q.x - Math.sin(q.yon) * m + Math.cos(q.yon) * w, q.z - Math.cos(q.yon) * m - Math.sin(q.yon) * w)));
    return bos.find(acik) ?? bos[0] ?? yer[2];
  };

  // Dolmuş duraklarından sonraki durağa hızlı yolculuk
  dolmus.duraklar.forEach((dur, idx) => {
    const sonraki = dolmus.duraklar[(idx + 1) % dolmus.duraklar.length];
    etkilesim.ekle({
      id: `dolmus-durak-${idx}`, x: dur.x, z: dur.z, r: 5.5,
      yazi: `F · Dolmuş → ${sonraki.ad} (10 ₺)`,
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: (c) => {
        if (!ode(10)) return;
        c.kip.gec('yaya', inisYeri(c, sonraki));
        bildir?.(`Dolmuşla geldin: ${sonraki.ad}`);
      },
    });
  });

  // Park ceplerinde düzgün park etme
  park.cepler.forEach((p, idx) => {
    etkilesim.ekle({
      id: `park-et-${idx}`, x: p.x, z: p.z, r: 7.5,
      one: () => 8, // "Araçtan in"den önce gelir (yoksa hiç çıkmıyordu)
      yazi: 'F · Park et ve in',
      kosul: (c) => c.kip.aktifAd === 'arac' && Math.abs(c.d.surus.hiz) < 2.2,
      eylem: (c) => {
        c.d.surus.hiz = 0;
        c.ses.kapiSesi(true);
        c.kip.gec('yaya', { x: c.d.surus.x + Math.cos(c.d.surus.yon) * 2.1, z: c.d.surus.z - Math.sin(c.d.surus.yon) * 2.1, yon: c.d.surus.yon });
        bildir?.(`Araç ${p.ad} içine güvenle park edildi.`);
      },
    });
  });

  let sure = 0;
  function guncelle(dt, oyuncu, surus, arabaEtkin, arazi = null) { // arazi: 4x4 kullanılıyorsa onun surus'u
    sure += dt;
    isiklar.guncelle(sure);
    dolmus.guncelle(dt, oyuncu);
    if (arabaEtkin && surus) { dolmus.carpisma(surus, dt); yakitBak(surus); } else if (arazi) dolmus.carpisma(arazi, dt);
    hayvanlar.guncelle(dt, oyuncu, arazi ?? surus, arabaEtkin || !!arazi);
  }

  return { grup, isiklar: isiklar.isiklar, guncelle, uzaklas: dolmus.uzaklas };
}
