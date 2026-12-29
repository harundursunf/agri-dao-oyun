// Şantiye iş makinesi kipi (Görev W): paletli kepçe, paletli dozer ve 3 dingilli damperli kamyon.
// - Kepçede sağ tık sürükleme (bom/kabin, Shift+sağ tık = arm) + fare tekerleği (kova) + klavye
// - Canlı şantiye göstergesi (#santiyeHud): kovadaki m³, kamyon kasa doluluk %, taşınan toplam m³ ve ₺, anlık adım yardımı
// - KaziAlani ile yönlü palet/lastik izi (kazi.iz(..., fx, fz, 'palet'|'lastik')), kazma/itme/dökme, çamur & toz parçacıkları
import { KaziAlani } from '../kazi.js';
import { kepceOlustur, dozerOlustur, kamyonOlustur, santiyeDonatiKur, camurTozuOlustur, SANTIYE_MERKEZ } from '../santiye.js';
import { yukleyiciOlustur } from '../yukleyici.js';
import { PROFIL } from '../stiller/ortak.js';
import { birlestirStatik } from '../birlestir.js';
import { eskit } from '../eskitme.js';
import { terasKur, kayaKumeleriKur } from '../santiye-ocak.js';
import { santiyeCevreKur } from '../santiye-cevre.js';
import { silindirOlustur, silindirSikistir } from '../makine-silindir.js';

const KAMERALAR = [
  { geri: 11.5, yuk: 5.0, bakYuk: 2.0 },
  { geri: 18.0, yuk: 8.5, bakYuk: 2.2 },
  { kabin: true }, // kabin içinden (modelde kabinGoz varsa)
];
// Yükleyici kova hazır konumları (1–4): [kol yükselişi, kova eğimi]
const KOVA_HAZIR = { Digit1: [-0.47, 0.0], Digit2: [-0.18, 0.48], Digit3: [0.82, 0.5], Digit4: [null, -0.92] };

// Yönlendirilmiş kutu (2B OBB - SAT) çarpışma çözücüsü:
// a ve b: { x, z, yon, hx, hz } (hx yarı en, hz yarı boy; +Z ileri yön)
// Çarpışıyorsa yalnızca a'yı b'nin dışına itecek en küçük vektör { nx, nz, derinlik } döner (b asla itilmez).
function obbCoz(a, b) {
  const sa = Math.sin(a.yon), ca = Math.cos(a.yon);
  const sb = Math.sin(b.yon), cb = Math.cos(b.yon);
  // Yerel eksenler: f (ileri +Z) = (sin, cos), r (sağ +X) = (cos, -sin)
  const afx = sa, afz = ca, arx = ca, arz = -sa;
  const bfx = sb, bfz = cb, brx = cb, brz = -sb;
  const dx = a.x - b.x, dz = a.z - b.z;
  const eksenler = [
    [arx, arz], [afx, afz],
    [brx, brz], [bfx, bfz],
  ];
  let enAz = Infinity, enNx = 0, enNz = 0;
  for (const [ex, ez] of eksenler) {
    const ra = Math.abs(arx * ex + arz * ez) * a.hx + Math.abs(afx * ex + afz * ez) * a.hz;
    const rb = Math.abs(brx * ex + brz * ez) * b.hx + Math.abs(bfx * ex + bfz * ez) * b.hz;
    const d = dx * ex + dz * ez;
    const bindirme = ra + rb - Math.abs(d);
    if (bindirme <= 0) return null;
    if (bindirme < enAz) {
      enAz = bindirme;
      const isaret = d >= 0 ? 1 : -1;
      enNx = ex * isaret;
      enNz = ez * isaret;
    }
  }
  return { nx: enNx, nz: enNz, derinlik: enAz };
}

const OBB_OLCU = {
  kepce:  { hx: 1.62, hz: 2.30 },
  dozer:  { hx: 1.95, hz: 2.75 },
  kamyon: { hx: 1.42, hz: 3.60 },
  araba:  { hx: 0.96, hz: 2.18 },
  yukleyici: { hx: 1.45, hz: 2.3 }, // arka şasi kutusu (ön dingil kutusu ayrı: kutular())
  silindir: { hx: 1.4, hz: 2.3 },   // keçi ayaklı silindir (çarpışmada iki kutu: kutular())
};
const MAX_TIRMANIS_EGIM = Math.tan((30 * Math.PI) / 180); // ~0.577 (30°)

export function santiyeKipiKur(ctx, { maxAniso = 4, paraEkle = null, bildir = null } = {}) {
  const { THREE, sahne, zemin, etkilesim, d } = ctx;

  let kazi = d.kazi ?? null;
  let yerelKazi = false;
  if (!kazi) {
    const { x: mx, z: mz } = SANTIYE_MERKEZ;
    kazi = new KaziAlani((x, z) => zemin.y(x, z), [mx - 90, mz - 90, mx + 90, mz + 90]);
    kazi.mesh.position.y = 0.08;
    sahne.add(kazi.mesh);
    yerelKazi = true;
  }

  const merkez = {
    x: (kazi.x0 + kazi.x1) / 2,
    z: (kazi.z0 + kazi.z1) / 2,
  };

  const santiyeGrup = new THREE.Group();
  santiyeGrup.name = 'santiye_tumu';
  sahne.add(santiyeGrup);

  const zeminY = (x, z) => (kazi.icinde(x, z) ? kazi.y(x, z) : zemin.y(x, z));
  const islaklik = (x, z) => {
    if (!kazi.icinde(x, z)) return 0;
    const i = Math.max(0, Math.min(kazi.nx - 1, Math.round((x - kazi.x0) / kazi.adim)));
    const j = Math.max(0, Math.min(kazi.nz - 1, Math.round((z - kazi.z0) / kazi.adim)));
    return kazi.islak[j * kazi.nx + i] ?? 0;
  };

  const donati = santiyeDonatiKur(merkez, { y: zeminY, yiginKur: (x, z, r, h, t) => kazi.yiginKur(x, z, r, h, t) }, maxAniso); // tepeler gerçek kazılabilir toprak
  santiyeGrup.add(donati.grup);
  // ocak (Claude-2): şantiyeyi çevreleyen kazılabilir teraslı tepeler, duvarlara gömülü sökülebilir küre kayalar; çevrede ağaç, bağ, bulut
  terasKur(kazi);
  const ocakK = kayaKumeleriKur(kazi, THREE); santiyeGrup.add(ocakK.grup);
  const cevre = santiyeCevreKur(zeminY, merkez, THREE, { kazi }); santiyeGrup.add(cevre.grup);
  birlestirStatik(donati.grup); // ofis, çit, konileri, kuleleri tek tek değil malzeme başına bir çizimde
  if (PROFIL.mobil) donati.isciler?.slice(2).forEach((k) => { if (k?.grup) k.grup.visible = false; }); // telefonda iki işçi yeter (her biri onlarca parça)

  const camur = camurTozuOlustur(160);
  santiyeGrup.add(camur.points);

  const kepceM = kepceOlustur();
  const dozerM = dozerOlustur();
  const kamyonM = kamyonOlustur();
  // Makinelerin durağan parçalarını birleştir: model farklı açılara oynatılır, konumu/görünürlüğü değişen parçalar korunur
  // (silindirler, damper, bıçak, tekerler...), geri kalanı grup grup malzeme başına tek çizime toplanır.
  function makineBirlestir(model, oynat, sifirla) {
    const tum = [];
    model.grup.traverse((o) => { if (o.isMesh) tum.push(o); });
    const once = new Map(tum.map((o) => [o, [o.position.clone(), o.quaternion.clone(), o.scale.clone(), o.visible]]));
    const korunan = new Set(model.tekerler ?? []);
    for (const v of Object.values(model)) if (v?.isObject3D && v !== model.grup) v.traverse((o) => korunan.add(o));
    try { oynat(); } catch {}
    for (const o of tum) { const [p, q, sc, vis] = once.get(o); if (!o.position.equals(p) || !o.quaternion.equals(q) || !o.scale.equals(sc) || o.visible !== vis) korunan.add(o); }
    try { sifirla(); } catch {}
    const gruplar = [];
    model.grup.traverse((o) => { if (o.children.length) gruplar.push(o); });
    for (const g of gruplar) birlestirStatik(g, korunan);
  }
  {
    const A = { ...kepceM.acilar };
    makineBirlestir(kepceM, () => { Object.assign(kepceM.acilar, { kabin: 0.7, bom: 0.5, arm: -0.8, kova: 0.9 }); kepceM.eklemleriUygula(); kepceM.toprakOran(0.8); },
      () => { Object.assign(kepceM.acilar, A); kepceM.eklemleriUygula(); kepceM.toprakOran(0); });
    const b0 = dozerM.bicakYuk;
    makineBirlestir(dozerM, () => { dozerM.bicakAyarla(b0 + 0.4); dozerM.toprakYiginOran?.(0.8); }, () => { dozerM.bicakAyarla(b0); dozerM.toprakYiginOran?.(0); });
    makineBirlestir(kamyonM, () => { kamyonM.damperAyarla(0.7); kamyonM.yukOran(0.6); }, () => { kamyonM.damperAyarla(0); kamyonM.yukOran(0); });
  }

  const makineler = {
    kepce:  { id: 'kepce',  ad: 'Paletli Kepçe',   model: kepceM,  x: merkez.x - 6,   z: merkez.z - 4,   yon: 0.7,  hiz: 0, dir: 0, egim: 0, yatis: 0, kovaYuk: 0, maxYuk: 3.5 },
    dozer:  { id: 'dozer',  ad: 'Dozer',           model: dozerM,  x: merkez.x + 12,  z: merkez.z - 8,   yon: 1.4,  hiz: 0, dir: 0, egim: 0, yatis: 0, bicakToprak: 0 },
    kamyon: { id: 'kamyon', ad: 'Damperli Kamyon', model: kamyonM, x: merkez.x - 0.8, z: merkez.z - 1.2, yon: 1.1,  hiz: 0, dir: 0, egim: 0, yatis: 0, yuk: 0, maxYuk: 14, damperAcik: false, dokulenAlan: 0 },
    yukleyici: { id: 'yukleyici', ad: 'Lastikli Yükleyici', model: yukleyiciOlustur(), x: merkez.x + 2, z: merkez.z + 12, yon: -1.1, hiz: 0, dir: 0, egim: 0, yatis: 0, kovaYuk: 0, maxYuk: 3.0, hazir: null },
    silindir: { id: 'silindir', ad: 'Keçi Ayaklı Silindir', model: silindirOlustur(), x: merkez.x + 14, z: merkez.z + 4, yon: 0, hiz: 0, dir: 0, egim: 0, yatis: 0, titresim: false, alan: 0, odenen: 0 }, // Claude-2: makine-silindir.js
  };
  // Çarpışma kutuları: yükleyici iki parça (arka şasi + ön dingil; kova serbest, kamyon kasasının üstüne uzanabilir)
  function kutular(m) {
    if (m.id === 'silindir') {
      const fx = Math.sin(m.yon), fz = Math.cos(m.yon), oy = m.yon + m.model.acilar.kirma;
      return [
        { x: m.x + Math.sin(oy) * 1.75, z: m.z + Math.cos(oy) * 1.75, yon: oy, hx: 1.4, hz: 1.25 },
        { x: m.x - fx * 2.4, z: m.z - fz * 2.4, yon: m.yon, hx: 1.25, hz: 1.9 },
      ];
    }
    if (m.id !== 'yukleyici') return [{ x: m.x, z: m.z, yon: m.yon, ...OBB_OLCU[m.id] }];
    const fx = Math.sin(m.yon), fz = Math.cos(m.yon), oy = m.yon + m.model.acilar.kirma;
    return [
      { x: m.x - fx * 2.0, z: m.z - fz * 2.0, yon: m.yon, hx: 1.45, hz: 2.25 },
      { x: m.x + Math.sin(oy) * 1.5, z: m.z + Math.cos(oy) * 1.5, yon: oy, hx: 1.45, hz: 0.95 },
    ];
  }
  // Şantiye içi sabit yapı kutuları (ofis, yakıt tankı, jeneratör, ek konteynerler, duvar/iskele/betoniyer)
  const sabitEngeller = [
    { x: merkez.x - 26, z: merkez.z - 24, yon: 0.2, hx: 3.4, hz: 1.6 },
    { x: merkez.x - 33.5, z: merkez.z - 22.8, yon: 0, hx: 2.0, hz: 1.3 },
    { x: merkez.x - 18.8, z: merkez.z - 25.5, yon: 0, hx: 1.6, hz: 1.0 },
    ...(donati.engeller ?? []),
  ];

  // 6 noktalı palet/tekerlek zemin teması (gövde tepeye oturur, toprağın içine gömülmez!)
  function zemineOturt(m, dt = 0.05, anlik = false) {
    if (m.id === 'yukleyici') return yukleyiciOturt(m, dt, anlik);
    if (m.id === 'silindir') return yukleyiciOturt(m, dt, anlik, { on: 1.75, arka: 2.55, izOn: 0.9, izArka: 0.96 });
    const o = OBB_OLCU[m.id];
    const hX = o.hx * 0.78, hZ = o.hz * 0.76;
    const fx = Math.sin(m.yon), fz = Math.cos(m.yon);
    const rx = fz, rz = -fx;
    const ornek = (u, w) => zeminY(m.x + fx * u + rx * w, m.z + fz * u + rz * w);
    const fl = ornek(hZ, hX), fr = ornek(hZ, -hX);
    const ml = ornek(0, hX),  mr = ornek(0, -hX);
    const rl = ornek(-hZ, hX), rr = ornek(-hZ, -hX);
    const orta = zeminY(m.x, m.z);
    const yOn = (fl + fr) * 0.5, yAr = (rl + rr) * 0.5;
    const ySol = (fl + ml + rl) / 3, ySag = (fr + mr + rr) / 3;
    // Gövde tepe sırtında toprağa girmesin diye orta ve yan ortalamalarının büyüğü alınır
    const hedefY = Math.max((yOn + yAr) * 0.5, (ml + mr) * 0.5, orta);
    const hedefEgim = Math.max(-0.62, Math.min(0.62, Math.atan2(yOn - yAr, hZ * 2)));
    const hedefYatis = Math.max(-0.48, Math.min(0.48, Math.atan2(ySol - ySag, hX * 2)));
    const k = anlik ? 1 : Math.min(1, dt * 12);
    m.y = anlik ? hedefY : m.y + (hedefY - m.y) * k;
    m.egim = anlik ? hedefEgim : m.egim + (hedefEgim - m.egim) * k;
    m.yatis = anlik ? hedefYatis : m.yatis + (hedefYatis - m.yatis) * k;
    m.model.grup.position.set(m.x, m.y, m.z);
    m.model.grup.rotation.set(-m.egim, m.yon, m.yatis);
  }

  // Gövde toprağa gömülür mü: taban alanı altındaki zemin, tekerlerin/paletlerin bastığı köşelerden geçen düzlemin
  // 0,45 m'den fazla üstüne çıkıyorsa (tümsek) ya da yan eğim ~29°, boyuna eğim ~32° üstündeyse gömülme payı (>0) döner.
  function gomulme(m, x, z) {
    let enKotu = 0;
    for (const k of kutular({ ...m, x, z })) {
      const fx = Math.sin(k.yon), fz = Math.cos(k.yon), rx = fz, rz = -fx, U = k.hz * 0.9, W = k.hx * 0.85;
      const p = (u, w) => zeminY(k.x + fx * u + rx * w, k.z + fz * u + rz * w);
      const c00 = p(-U, -W), c01 = p(-U, W), c10 = p(U, -W), c11 = p(U, W);
      for (const [a, b] of [[0, 0], [0, -1], [0, 1], [-1, 0], [1, 0], [0.5, 0], [-0.5, 0]]) {
        const tu = (a + 1) / 2, tw = (b + 1) / 2;
        const duz = (c00 * (1 - tu) + c10 * tu) * (1 - tw) + (c01 * (1 - tu) + c11 * tu) * tw;
        enKotu = Math.max(enKotu, p(a * U, b * W) - duz - 0.45);
      }
      enKotu = Math.max(enKotu, Math.abs(c01 + c11 - c00 - c10) / (4 * W) - 0.55, Math.abs(c10 + c11 - c00 - c01) / (4 * U) - 0.62);
    }
    return enKotu;
  }

  // Yükleyici: dört teker temas noktası (arka dingil arka şasiye, ön dingil kırılan ön şasiye bağlı)
  function yukleyiciOturt(m, dt, anlik, { on = 1.65, arka = 1.65, izOn = 1.06, izArka = 1.06 } = {}) { // kırma şasi: ön dingil (ön şasiye bağlı) ve arka dingil temas noktaları
    const fx = Math.sin(m.yon), fz = Math.cos(m.yon), rx = fz, rz = -fx, oy = m.yon + m.model.acilar.kirma, ofx = Math.sin(oy), ofz = Math.cos(oy);
    const IZ = izArka, L = (on + arka) / 2;
    const ral = zeminY(m.x - fx * arka + rx * izArka, m.z - fz * arka + rz * izArka), rar = zeminY(m.x - fx * arka - rx * izArka, m.z - fz * arka - rz * izArka);
    const ofl = zeminY(m.x + ofx * on + ofz * izOn, m.z + ofz * on - ofx * izOn), ofr = zeminY(m.x + ofx * on - ofz * izOn, m.z + ofz * on + ofx * izOn);
    const yOn = (ofl + ofr) / 2, yAr = (ral + rar) / 2;
    const hedefY = (yOn + yAr) / 2;
    const hedefEgim = Math.max(-0.6, Math.min(0.6, Math.atan2(yOn - yAr, L * 2)));
    const hedefYatis = Math.max(-0.45, Math.min(0.45, Math.atan2((ral + ofl) / 2 - (rar + ofr) / 2, IZ * 2) * 0.7)); // salınımlı ön dingil yatışın bir kısmını yutar
    const k = anlik ? 1 : Math.min(1, dt * 10);
    m.y = anlik ? hedefY : m.y + (hedefY - m.y) * k;
    m.egim += (hedefEgim - m.egim) * k; m.yatis += (hedefYatis - m.yatis) * k;
    m.model.grup.position.set(m.x, m.y, m.z);
    m.model.grup.rotation.set(-m.egim, m.yon, m.yatis);
    m.model.grup.updateMatrixWorld(true);
  }

  // makine boyaları eskimiş: çizik, pas lekesi, alttan çamur
  for (const m of Object.values(makineler)) m.model.grup.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) for (const mt of [].concat(o.material)) if (mt?.isMeshStandardMaterial) eskit(mt); });

  for (const m of Object.values(makineler)) {
    zemineOturt(m, 0.05, true);
    santiyeGrup.add(m.model.grup);

    etkilesim.ekle({
      id: `santiye-bin-${m.id}`,
      x: () => m.x,
      z: () => m.z,
      r: 5.5,
      yazi: (c) => (c.ekonomi && !c.ekonomi.isAcikMi('santiye') ? `F · ${m.ad} (ehliyet ${c.ekonomi.fiyat('santiye').toLocaleString('tr-TR')} ₺)` : `F · ${m.ad} kullan`),
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: (c) => { if (c.ekonomi && !c.ekonomi.kilitBildir('santiye')) return; c.kip.gec('santiye', { makine: m }); }, // ehliyet alınmadan makine kullanılmaz
    });
  }

  etkilesim.ekle({
    id: 'santiye-in',
    x: (c) => c.kip.konum().x,
    z: (c) => c.kip.konum().z,
    r: 12,
    yazi: 'F · Makineden in',
    kosul: (c) => c.kip.aktifAd === 'santiye',
    eylem: (c) => {
      if (!aktif) return;
      c.kip.gec('yaya', { x: aktif.x + Math.cos(aktif.yon) * 3.0, z: aktif.z - Math.sin(aktif.yon) * 3.0, yon: aktif.yon });
    },
  });

  let aktif = null;
  let kamYon = 0, kamEgim = 0.28, kamKipi = 0, ilkKare = true, kamPos = null;
  let izSayac = 0, hudSayac = 0;
  let toplamTasinan = 0, toplamKazanc = 0;
  let kasaUstunde = false;
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3(), tmpV3 = new THREE.Vector3(), tmpK = new THREE.Vector3();
  let kabinKam = false, eskiNear = null;

  const hudEl = typeof document !== 'undefined' ? document.getElementById('santiyeHud') : null;
  function hudGuncelle() {
    if (!hudEl) return;
    if (!aktif) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    const kp = aktif.id === 'yukleyici' ? makineler.yukleyici : makineler.kepce, km = makineler.kamyon;
    const kovaYuzde = Math.round((kp.kovaYuk / kp.maxYuk) * 100);
    const kasaYuzde = Math.round((km.yuk / km.maxYuk) * 100);
    let yardim = '';
    const T = (dokun, tus) => (document.documentElement.classList.contains('dok-acik') ? dokun : tus); // telefonda tuş adı yerine düğmenin adı
    if (aktif.id === 'silindir') {
      yardim = `Sıkıştırılan <b>${Math.round(aktif.alan)} m²</b> · ${aktif.titresim ? 'titreşim açık' : T('titreşimi düğmeden aç', 'V ile titreşimi aç')} · dökülen gevşek toprağın üstünden geç`;
    } else if (aktif.id === 'yukleyici') {
      if (km.yuk >= km.maxYuk - 0.15) yardim = T('Kamyon doldu! Makineden in → kamyona bin → döküm alanına götür', 'Kamyon doldu! F ile in → kamyona bin → döküm alanına götür');
      else if (kasaUstunde) yardim = T('Kova kamyon kasasının üstünde · "Boşalt"a bas', 'Kova kamyon kasasının üstünde · 4 ya da X ile boşalt');
      else if (kp.kovaYuk < 0.3) yardim = T('"Kazı" ile kovayı indir, toprağa ya da yığına doğru sür → kova dolar', '1 ile kovayı yere indir, toprağa ya da yığına doğru sür → kova dolar');
      else yardim = T('"Kaldır"a bas, kamyonun yanına yanaş, "Boşalt"a bas (yere de dökebilirsin)', '3 ile kaldır, kamyonun yanına yanaş, 4 ile boşalt (yere de dökebilirsin)');
    } else if (aktif.id === 'kepce') {
      if (km.yuk >= km.maxYuk - 0.15) yardim = T('Kamyon doldu! Makineden in → Kamyona bin → Döküm alanına götür', 'Kamyon doldu! F ile in → Kamyona bin → Döküm alanına götür');
      else if (kp.kovaYuk < 0.25) yardim = T('Kovayı "Bom in" ile yere indir → otomatik kazar', 'Kovayı yere indir (I/K veya sağ tık ↓) → otomatik kazar');
      else if (kasaUstunde) yardim = T('Kamyon kasası üstündesin! "Boşalt"a bas', 'Kamyon kasası üstündesin! M veya fare tekerleğiyle dök');
      else yardim = T('Kabini yeşil halkalı kamyon kasasına çevir', 'Kabini yeşil halkalı kamyon kasasına çevir (J/L veya sağ tık)');
    } else if (aktif.id === 'dozer') {
      yardim = makineler.dozer.model.bicakYuk < 0.15
        ? 'Bıçak zeminde · İleri sürerek toprağı it ve tesviye et'
        : T('Bıçağı zemine indir', 'G ile bıçağı zemine indir (R kaldırır)');
    } else {
      const dMes = Math.round(Math.hypot(km.x - donati.dokumAlani.x, km.z - donati.dokumAlani.z));
      if (km.yuk < 0.3) yardim = 'Kasa boş · Yeşil yanaşma halkasına park edip kepçeyle doldur';
      else if (dMes < donati.dokumAlani.r + 3) yardim = T('Döküm alanındasın! Damper düğmesiyle toprağı dök', 'Döküm alanındasın! B ile damperi kaldırıp toprağı dök');
      else yardim = `Döküm alanına sür (${dMes} m · sarı konili alan)`;
    }
    hudEl.innerHTML =
      `<div class="shSatir"><span>Kova <b>${kp.kovaYuk.toFixed(1)}/${kp.maxYuk} m³</b></span>` +
      `<div class="shBar"><i style="width:${kovaYuzde}%"></i></div>` +
      `<span>Kasa <b>%${kasaYuzde}</b> (${km.yuk.toFixed(1)} m³${(ocakK.kasaHacim?.(km.model) ?? 0) > 0.05 ? ` + kaya ${ocakK.kasaHacim(km.model).toFixed(1)} m³` : ''})</span>` +
      `<div class="shBar"><i style="width:${kasaYuzde}%;background:#5cd47d"></i></div>` +
      `<span>Taşınan <b>${toplamTasinan.toFixed(1)} m³</b> · <b>${toplamKazanc} ₺</b></span></div>` +
      `<div class="shYardim">${yardim}</div>`;
  }

  // Oyuncu arabasının şantiye iş makinelerinin ve sabit yapıların içinden geçmesini önleyen OBB çarpışma çözücü
  function arabaCarpismaCoz(surus) {
    if (!surus || Math.hypot(surus.x - merkez.x, surus.z - merkez.z) > 150) return false;
    let carpti = false;
    const arabaBox = { x: surus.x, z: surus.z, yon: surus.yon, ...OBB_OLCU.araba };
    const tumEngeller = [
      ...Object.values(makineler).flatMap(kutular),
      ...sabitEngeller,
    ];
    for (const mBox of tumEngeller) {
      const c = obbCoz(arabaBox, mBox);
      if (c) {
        surus.x += c.nx * (c.derinlik + 0.03);
        surus.z += c.nz * (c.derinlik + 0.03);
        arabaBox.x = surus.x; arabaBox.z = surus.z;
        const fx = Math.sin(surus.yon), fz = Math.cos(surus.yon);
        const vn = (fx * surus.hiz) * c.nx + (fz * surus.hiz) * c.nz;
        if (vn < 0) surus.hiz *= 0.15;
        surus.yanalHiz *= 0.25;
        carpti = true;
      }
    }
    return carpti;
  }

  // Yaya kipindeki karakterin konteynerler, duvar, iskele ve şantiye makinelerinin içinden geçmesini önler
  // şantiye gölgelendiricilerini arka planda derle (paralel derleme varsa ana iş parçacığı donmaz); bitince görünür olur
  let derlendi = !ctx.renderer?.compileAsync;
  if (!derlendi) {
    santiyeGrup.visible = true;
    ctx.renderer.compileAsync(santiyeGrup, ctx.kamera, sahne).catch(() => {}).finally(() => { derlendi = true; });
    santiyeGrup.visible = false;
  }

  function yayaEngelMi(px, pz, r = 0.42) {
    if (Math.hypot(px - merkez.x, pz - merkez.z) > 120) return false;
    const yBox = { x: px, z: pz, yon: 0, hx: r, hz: r };
    for (const sEng of sabitEngeller) {
      if (obbCoz(yBox, sEng)) return true;
    }
    for (const m of Object.values(makineler)) if (m !== aktif && kutular(m).some((b) => obbCoz(yBox, b))) return true;
    return false;
  }

  function guncelleArkaPlan(dt, px, pz) {
    const yakin = Math.hypot(px - merkez.x, pz - merkez.z) < 1600;
    santiyeGrup.visible = yakin && derlendi; // gölgelendiriciler arka planda derlenene kadar gizli (girişte takılma olmasın)
    if (yerelKazi) kazi.mesh.visible = yakin;
    if (!yakin) return;
    kazi.guncelle();
    const ocakSonuc = ocakK.guncelle(dt, Object.values(makineler).map((m) => ({ x: m.x, z: m.z, r: 2.2 }))); // gevşek kayaları makineler iter
    if (ocakSonuc?.dokulen > 0 && Math.hypot(ocakSonuc.x - donati.dokumAlani.x, ocakSonuc.z - donati.dokumAlani.z) < donati.dokumAlani.r + 3) {
      const tl = Math.round(ocakSonuc.dokulen * 80); toplamKazanc += tl; toplamTasinan += ocakSonuc.dokulen;
      paraEkle?.(tl); bildir?.(`Kaya döküm alanına döküldü! +${tl} ₺`);
    }
    cevre.guncelle(dt);
    camur.guncelle(dt);
    donati.guncelle(dt, px, pz);
    // Duran makinelerin altındaki toprak kazılır/yığılırsa gövdeler zemine uyum sağlasın
    for (const m of Object.values(makineler)) {
      if (m !== aktif) zemineOturt(m, dt);
    }
    // küre zemine makine gölgesi (yumuşak leke)
    kazi.golgeAyarla?.(Object.values(makineler).map((m) => [m.x, m.z, m.id === 'kamyon' ? 4.2 : m.id === 'yukleyici' ? 4.6 : 3.6, 0.5]));
    // Kamyon yükleme hedef halkası yalnızca kepçe doluyken parlar
    kamyonM.hedefHalka.visible = aktif?.id === 'kepce' && makineler.kepce.kovaYuk > 0.25 && makineler.kamyon.yuk < makineler.kamyon.maxYuk - 0.1;
  }

  return {
    ad: 'santiye',
    merkez,
    kazi,
    makineler,
    santiyeGrup,
    dokumAlani: donati.dokumAlani,
    arabaCarpismaCoz,
    yayaEngelMi,
    guncelleArkaPlan,

    gir(c, veri) {
      aktif = veri?.makine ?? makineler.kepce;
      kamYon = aktif.yon;
      kamEgim = 0.28;
      ilkKare = true;
      hudGuncelle();
      if (aktif.id === 'silindir') {
        c.hud.ipucuAyarla(
          '<b>Keçi Ayaklı Silindir</b> · <kbd>W</kbd><kbd>S</kbd> sür · <kbd>A</kbd><kbd>D</kbd> kırma direksiyon · <kbd>V</kbd> titreşim aç/kapa<br>' +
          'Gevşek toprağın üstünden geç → sıkıştırır ve düzler (₺) · <kbd>C</kbd> kamera / kabin · <kbd>F</kbd> in',
        );
      } else if (aktif.id === 'yukleyici') {
        c.hud.ipucuAyarla(
          '<b>Yükleyici</b> · <kbd>W</kbd><kbd>S</kbd> sür · <kbd>A</kbd><kbd>D</kbd> kırma direksiyon · <kbd>1</kbd> kazı <kbd>2</kbd> taşı <kbd>3</kbd> kaldır <kbd>4</kbd> boşalt<br>' +
          '<kbd>E</kbd><kbd>Q</kbd> kol · <kbd>Z</kbd><kbd>X</kbd> kova · <kbd>Tekerlek</kbd> kol · <kbd>C</kbd> kamera / kabin · <kbd>F</kbd> in',
        );
      } else if (aktif.id === 'kepce') {
        c.hud.ipucuAyarla(
          '<b>Kepçe</b> · <kbd>Sağ tık</kbd> kabin/bom · <kbd>Shift+Sağ</kbd> arm · <kbd>Tekerlek</kbd> kova · <kbd>J</kbd><kbd>L</kbd><kbd>I</kbd><kbd>K</kbd><kbd>U</kbd><kbd>O</kbd><kbd>N</kbd><kbd>M</kbd><br>' +
          '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> palet · <kbd>Sol tık</kbd> kamera · <kbd>C</kbd> açı · <kbd>F</kbd> in',
        );
      } else if (aktif.id === 'dozer') {
        c.hud.ipucuAyarla(
          '<b>Dozer</b> · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> palet · <kbd>R</kbd> bıçak kaldır · <kbd>G</kbd> bıçak indir (toprak iter)<br>' +
          '<kbd>Sol tık</kbd> kamera · <kbd>C</kbd> açı · <kbd>F</kbd> in · <kbd>H</kbd> harita',
        );
      } else {
        c.hud.ipucuAyarla(
          '<b>Damperli Kamyon</b> · <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> sür · <kbd>B</kbd> damperi kaldır/indir (döküm alanında dök → ₺)<br>' +
          '<kbd>Sol tık</kbd> kamera · <kbd>C</kbd> açı · <kbd>F</kbd> in · <kbd>H</kbd> harita',
        );
      }
    },

    cik(c) {
      aktif?.model.surucu?.birak(); // inince kabin boş kalır
      if (eskiNear !== null) { c.kamera.near = eskiNear; c.kamera.updateProjectionMatrix(); eskiNear = null; }
      kabinKam = false;
      aktif = null;
      kamyonM.hedefHalka.visible = false;
      hudGuncelle();
      c.ses.dizelGuncelle(0, false);
      c.ses.hidrolikGuncelle(false);
    },

    guncelle(c, dt) {
      if (!aktif) return;
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kamKipi = (kamKipi + 1) % KAMERALAR.length;
      if (g.fare.surukle) {
        kamYon -= g.fare.dx * 0.0055;
        kamEgim = Math.max(-0.1, Math.min(1.05, kamEgim + g.fare.dy * 0.005));
      }

      const ileri = (g.basili.gaz ? 1 : 0) - (g.basili.fren ? 1 : 0);
      const don = g.basili.direksiyon ? Math.max(-1, Math.min(1, g.basili.direksiyon)) : (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0); // telefondaki direksiyon ara değer verir
      const islak = islaklik(aktif.x, aktif.z);
      let hidroEtkin = false;

      // ---- 1) Hareket fiziği ----
      let ilerlemeYon = aktif.yon;
      if (aktif.id === 'silindir') { // keçi ayaklı silindir: kırma şasi, yavaş (~11 km/sa)
        const A = aktif.model.acilar;
        const hedef = ileri > 0 ? 3.0 : ileri < 0 ? -2.2 : 0;
        aktif.hiz += (hedef - aktif.hiz) * Math.min(1, dt * (ileri !== 0 ? 1.2 : 2.4));
        if (g.basili.elFreni) aktif.hiz *= Math.max(0, 1 - dt * 6);
        A.kirma += (don * 0.62 - A.kirma) * Math.min(1, dt * 1.8);
        aktif.yon += (aktif.hiz * Math.sin(A.kirma) / (1.75 * Math.cos(A.kirma) + 2.55)) * dt;
        ilerlemeYon = aktif.yon + A.kirma * 0.4;
        aktif.model.tekerDondur((aktif.hiz * dt) / 0.87, (aktif.hiz * dt) / 0.78);
      } else if (aktif.id === 'yukleyici') {
        const A = aktif.model.acilar;
        const maxHiz = 8.5 * (1 - islak * 0.25);
        const hedef = ileri > 0 ? maxHiz : ileri < 0 ? -4.2 : 0;
        aktif.hiz += (hedef - aktif.hiz) * Math.min(1, dt * (ileri !== 0 ? 1.4 : 2.6));
        if (g.basili.elFreni) aktif.hiz *= Math.max(0, 1 - dt * 6);
        A.kirma += (don * 0.68 - A.kirma) * Math.min(1, dt * 2.0);   // kırma şasi direksiyonu (±39°)
        aktif.yon += (aktif.hiz * Math.sin(A.kirma) / (1.65 * (1 + Math.cos(A.kirma)))) * dt;
        ilerlemeYon = aktif.yon + A.kirma * 0.5;
        const dTeker = (aktif.hiz * dt) / 0.82;
        aktif.model.tekerDondur(dTeker, dTeker);
      } else if (aktif.id === 'kepce' || aktif.id === 'dozer') {
        const maxHiz = aktif.id === 'dozer' ? 3.0 : 2.2; // dozer ~11 km/sa, paletli kepçe ~8 km/sa
        const camurFren = 1 - islak * 0.24;
        const hedef = ileri * maxHiz * camurFren;
        aktif.hiz += (hedef - aktif.hiz) * Math.min(1, dt * 4.5);
        const omega = don * (aktif.id === 'dozer' ? 1.15 : 0.85);
        aktif.yon += omega * dt;
        // paletler: iki yan ayrı hızda akar (dönerken iç palet yavaş/geri, dış palet hızlı); dişli ve makaralar döner
        aktif.model.paletler?.forEach((pl) => pl.userData.ilerlet?.((aktif.hiz - omega * pl.position.x) * dt));
      } else {
        const maxHiz = 15.5 * (1 - islak * 0.28);
        const hedef = ileri > 0 ? maxHiz : ileri < 0 ? -5.0 : 0;
        aktif.hiz += (hedef - aktif.hiz) * Math.min(1, dt * (ileri !== 0 ? 1.8 : 2.8));
        aktif.dir += (don * 0.45 - aktif.dir) * Math.min(1, dt * 4.5);
        aktif.yon += (aktif.hiz * Math.tan(aktif.dir) / 4.2) * (1 - islak * 0.22) * dt;
        for (const t of aktif.model.tekerler) t.rotation.x += (aktif.hiz / 0.56) * dt;
      }

      const fx = Math.sin(aktif.yon), fz = Math.cos(aktif.yon);
      const oAkt = OBB_OLCU[aktif.id];
      const yonIs = Math.sign(aktif.hiz) || 1;
      let nx = aktif.x + Math.sin(ilerlemeYon) * aktif.hiz * dt;
      let nz = aktif.z + Math.cos(ilerlemeYon) * aktif.hiz * dt;

      // 1a) Dik toprak yığını tırmanma sınırı (~30°; bıçağı inik dozer 42°'ye kadar sıyırarak ilerleyebilir)
      const sinirEgim = aktif.id === 'dozer' && aktif.model.bicakYuk < 0.16 ? 0.90 : MAX_TIRMANIS_EGIM;
      const ySimdi = zeminY(aktif.x, aktif.z);
      const onUzak = oAkt.hz * 0.88;
      const yUc1 = zeminY(nx + fx * yonIs * onUzak, nz + fz * yonIs * onUzak);
      const yUc2 = zeminY(nx + fx * yonIs * (onUzak + 1.0), nz + fz * yonIs * (onUzak + 1.0));
      const ileriEgim = Math.max((yUc1 - ySimdi) / onUzak, (yUc2 - yUc1) / 1.0);
      if (Math.abs(aktif.hiz) > 0.05 && ileriEgim > sinirEgim) {
        // Dik yığına gömülmez: durur ve hafif geri kayar
        nx = aktif.x - fx * yonIs * Math.min(0.18, (ileriEgim - sinirEgim) * 0.45) * dt * 4;
        nz = aktif.z - fz * yonIs * Math.min(0.18, (ileriEgim - sinirEgim) * 0.45) * dt * 4;
        aktif.hiz *= -0.12;
      }

      // tepenin içine (yandan, çaprazlama, sırtına) girmesin; daha kötüye gitmeyen harekete izin (sıkışıp kalmasın)
      if (!(aktif.id === 'dozer' && aktif.model.bicakYuk < 0.16) && kazi.icinde(nx, nz, 4)) {
        const yeni = gomulme(aktif, nx, nz);
        if (yeni > 0 && yeni > gomulme(aktif, aktif.x, aktif.z) - 0.01) { nx = aktif.x; nz = aktif.z; aktif.hiz *= -0.15; }
      }
      // büyük kayaya çarpınca durur (Claude-2: ocakK.engelMi); daha kötüye gitmeyen harekete izin
      {
        const kayaD = (x, z) => { let d = 0; for (const sc of [-0.7, 0, 0.7]) { const e = ocakK.engelMi(x + fx * oAkt.hz * sc, z + fz * oAkt.hz * sc, oAkt.hx); if (e) d = Math.max(d, e.derinlik); } return d; };
        const dk = kayaD(nx, nz);
        if (dk > 0 && dk >= kayaD(aktif.x, aktif.z) - 0.001) { nx = aktif.x; nz = aktif.z; aktif.hiz *= -0.15; }
      }
      if (c.zemin.icinde ? c.zemin.icinde(nx, nz, 55) : true) {
        aktif.x = nx;
        aktif.z = nz;
      } else {
        aktif.hiz = 0;
      }

      // 1b) Yönlendirilmiş kutu (OBB) araç–araç ve sabit yapı çarpışması (hareketsiz araç asla itilmez!)
      const digerKutular = [];
      for (const m of Object.values(makineler)) {
        if (m !== aktif) digerKutular.push(...kutular(m));
      }
      if (c.d?.surus) {
        digerKutular.push({ x: c.d.surus.x, z: c.d.surus.z, yon: c.d.surus.yon, ...OBB_OLCU.araba });
      }
      for (const sEng of sabitEngeller) digerKutular.push(sEng);
      for (let tur = 0; tur < 2; tur++) for (const aktBox of kutular(aktif)) {
        for (const dig of digerKutular) {
          const carp = obbCoz(aktBox, dig);
          if (carp) {
            aktif.x += carp.nx * (carp.derinlik + 0.025);
            aktif.z += carp.nz * (carp.derinlik + 0.025);
            aktBox.x += carp.nx * (carp.derinlik + 0.025); aktBox.z += carp.nz * (carp.derinlik + 0.025);
            const vn = (fx * aktif.hiz) * carp.nx + (fz * aktif.hiz) * carp.nz;
            if (vn < 0) aktif.hiz *= 0.15;
          }
        }
      }

      // 1c) 6 noktalı palet/tekerlek zemin teması (eğim + yatış, gövde tepeye tam oturur)
      zemineOturt(aktif, dt);

      // Yönlü palet / lastik izi (kazi.iz yeni + eski imzayla uyumlu) ve çamur sıçraması
      izSayac += Math.abs(aktif.hiz) * dt;
      if (izSayac > 0.45 && kazi.icinde(aktif.x, aktif.z, 2)) {
        izSayac = 0;
        const rx = fz, rz = -fx;
        const tur = aktif.id === 'kamyon' || aktif.id === 'yukleyici' || aktif.id === 'silindir' ? 'lastik' : 'palet';
        const izEn = aktif.id === 'kamyon' ? 0.48 : aktif.id === 'yukleyici' ? 0.6 : 0.62;
        kazi.iz(aktif.x + rx * 1.20, aktif.z + rz * 1.20, izEn, fx, fz, tur);
        kazi.iz(aktif.x - rx * 1.20, aktif.z - rz * 1.20, izEn, fx, fz, tur);
        if (islak > 0.16 && Math.abs(aktif.hiz) > 1.0) {
          camur.yay(aktif.x - fx * 1.4 + rx * 1.15, aktif.y, aktif.z - fz * 1.4 + rz * 1.15, -fx * 1.5, 1.4, -fz * 1.5, 2);
          camur.yay(aktif.x - fx * 1.4 - rx * 1.15, aktif.y, aktif.z - fz * 1.4 - rz * 1.15, -fx * 1.5, 1.4, -fz * 1.5, 2);
        }
      }

      // ---- 2) Makineye özgü kontroller ----
      kasaUstunde = false;
      if (aktif.id === 'silindir') {
        const Y = aktif.model;
        if (g.tusuAldi('KeyV')) { aktif.titresim = !aktif.titresim; bildir?.(aktif.titresim ? 'Titreşim açık · daha çabuk sıkıştırır' : 'Titreşim kapalı'); }
        Y.uygula(); Y.grup.updateMatrixWorld(true);
        if (Math.abs(aktif.hiz) > 0.1) {
          const tv = Y.tamburDunya(tmpV), ty = Y.onYon(tmpV2), yon = Math.sign(aktif.hiz);
          if (kazi.icinde(tv.x, tv.z, 2)) aktif.alan += silindirSikistir(kazi, tv.x, tv.z, ty.x * yon, ty.z * yon, 2.13, dt * (aktif.titresim ? 1.6 : 1));
        }
        Y.titresim(aktif.titresim, dt);
        if (aktif.titresim) hidroEtkin = true;
        // sıkıştırma ödemesi: her 40 m² için 60 ₺
        while (aktif.alan - aktif.odenen >= 40) { aktif.odenen += 40; toplamKazanc += 60; paraEkle?.(60); bildir?.(`Zemin sıkıştırıldı (${Math.round(aktif.alan)} m²) · +60 ₺`); }
        Y.tepeLamba && (Y.tepeLamba.rotation.y += dt * 6);
      } else if (aktif.id === 'yukleyici') {
        const Y = aktif.model, A = Y.acilar;
        for (const [tus, [kh, ke]] of Object.entries(KOVA_HAZIR)) if (g.tusuAldi(tus)) aktif.hazir = { kol: kh ?? A.kol, kova: ke };
        const qe = (g.basili.KeyE ? 1 : 0) - (g.basili.KeyQ ? 1 : 0), zx = (g.basili.KeyZ ? 1 : 0) - (g.basili.KeyX ? 1 : 0);
        let kolHiz = qe * 0.55, kovaHiz = zx * 0.95;
        if (qe || zx) aktif.hazir = null;
        if (g.fare.tekerlek) { A.kol -= g.fare.tekerlek * 0.05; aktif.hazir = null; hidroEtkin = true; }
        if (g.fare.sagSurukle && g.fare.sagDy) { A.kova -= g.fare.sagDy * 0.006; aktif.hazir = null; hidroEtkin = true; }
        if (aktif.hazir) { // hazır konuma hidrolik hızıyla git
          const dk = aktif.hazir.kol - A.kol, dv = aktif.hazir.kova - A.kova;
          kolHiz = Math.sign(dk) * Math.min(0.55, Math.abs(dk) / dt);
          kovaHiz = Math.sign(dv) * Math.min(0.95, Math.abs(dv) / dt);
          if (Math.abs(dk) < 0.004 && Math.abs(dv) < 0.004) aktif.hazir = null;
        }
        if (kolHiz || kovaHiz) hidroEtkin = true;
        A.kol = Math.max(-0.5, Math.min(0.85, A.kol + kolHiz * dt));
        A.kova = Math.max(-0.95, Math.min(0.62, A.kova + kovaHiz * dt));
        Y.uygula(); Y.grup.updateMatrixWorld(true);
        const agiz = Y.kovaAgizDunya(tmpV), oy = Y.onYon(tmpV2), gY = zeminY(agiz.x, agiz.z), batma = gY - agiz.y;
        // TEK PARÇA KAYA: kova boş ve toplanmışken (2 Taşı) kayaya değince kavrar; düz kovayla (1 Kazı) dalınca küre küre söker
        if (aktif.tasinan == null && aktif.kovaYuk < 0.3 && A.kova > 0.3 && ocakK.enYakin(agiz.x, agiz.y, agiz.z) < 0.6) { const id = ocakK.kavra(agiz.x, agiz.y, agiz.z, 0.7); if (id >= 0) { aktif.tasinan = id; bildir?.('Kaya kovada · kamyonun üstüne getirip 4 ile bırak'); } }
        if (aktif.tasinan != null) { const ic = Y.kovaIcDunya(tmpK); ocakK.tasi(aktif.tasinan, ic.x, ic.y + ocakK.yaricap(aktif.tasinan) * 0.5, ic.z); }
        // KAZMA: kova ağzı toprağa değerken ileri sürünce önündeki toprak kovaya dolar (yığına dalınca daha çok, makine yavaşlar)
        if (aktif.tasinan == null && aktif.hiz > 0.12 && A.kova > -0.2 && aktif.kovaYuk < aktif.maxYuk && kazi.icinde(agiz.x, agiz.z, 2)) {
          const onY = zeminY(agiz.x + oy.x * 0.8, agiz.z + oy.z * 0.8), ust = Math.max(0, onY - agiz.y), derin = Math.max(0, batma + 0.06);
          if (ocakK.enYakin(agiz.x, agiz.y, agiz.z) < 0.5) { // kova kayaya değdi: kayadan küre sökülür
            const v = ocakK.kaz(agiz.x, agiz.y, agiz.z, 0.7, aktif.maxYuk - aktif.kovaYuk);
            if (v > 0) { aktif.kovaYuk = Math.min(aktif.maxYuk, aktif.kovaYuk + v); Y.toprakOran(aktif.kovaYuk / aktif.maxYuk); aktif.hiz *= 0.6; hidroEtkin = true; }
          }
          if (derin > 0 || ust > 0.05) {
            const iste = Math.min(aktif.maxYuk - aktif.kovaYuk, aktif.hiz * dt * 2.7 * Math.min(1.1, derin + ust * 0.7));
            const alinan = kazi.kaz(agiz.x + oy.x * 0.45, agiz.z + oy.z * 0.45, 1.45, iste);
            if (alinan > 0) {
              aktif.kovaYuk = Math.min(aktif.maxYuk, aktif.kovaYuk + alinan);
              Y.toprakOran(aktif.kovaYuk / aktif.maxYuk);
              aktif.hiz *= Math.max(0.2, 1 - dt * (1.5 + 3 * Math.min(1, derin + ust)));
              if (Math.random() < 0.7) kazi.kazSacilma?.(agiz.x + oy.x * 0.3, Math.max(gY, agiz.y) + 0.15, agiz.z + oy.z * 0.3, 8);
              kazi.itTane?.(agiz.x + oy.x * 0.7, Math.max(gY, agiz.y) + 0.1, agiz.z + oy.z * 0.7, oy.x, oy.z, 2.6, kazi.mobil ? 1 : 4); // önündeki toplar yuvarlanır
              hidroEtkin = true;
            }
          }
        }
        if (batma > 0.42 && aktif.hiz > 0) aktif.hiz = Math.min(aktif.hiz, 0.25); // çok derine dalmaz
        // dolu kova yerde ileri sürülünce bıçak gibi toprağı önüne iter (set birikir), önünde toplar yuvarlanır
        if (aktif.kovaYuk >= aktif.maxYuk - 0.05 && aktif.hiz > 0.3 && batma > -0.1 && A.kova > -0.2 && kazi.icinde(agiz.x, agiz.z, 3)) {
          const itilen = kazi.it(agiz.x, agiz.z, oy.x, oy.z, 2.7, 0.1 * dt * 6);
          if (itilen > 0.005) { aktif.hiz *= Math.max(0.35, 1 - dt * 1.2); hidroEtkin = true; }
        }
        // BOŞALTMA: kova öne eğilince toprak akar; kamyon kasasının üstündeyse kasaya, değilse yere top top dökülür
        const km = makineler.kamyon, kp = km.model.kasaDunyaKonum(tmpV3), kfx = Math.sin(km.yon), kfz = Math.cos(km.yon);
        const kdx = agiz.x - kp.x, kdz = agiz.z - kp.z, kBoy = kdx * kfx + kdz * kfz, kEn = kdx * kfz - kdz * kfx;
        kasaUstunde = Math.abs(kBoy) < 2.8 && Math.abs(kEn) < 1.5 && agiz.y > kp.y + 0.2;
        if (aktif.tasinan != null && A.kova < -0.22) { ocakK.birak(aktif.tasinan, kasaUstunde ? km.model : null); aktif.tasinan = null; }
        if (aktif.kovaYuk > 0.02 && A.kova < -0.22) {
          const akis = Math.min(aktif.kovaYuk, (0.6 + 3.4 * Math.min(1, (-A.kova - 0.22) / 0.5)) * dt);
          aktif.kovaYuk -= akis;
          Y.toprakOran(aktif.kovaYuk / aktif.maxYuk);
          if (kasaUstunde && km.yuk < km.maxYuk) {
            km.yuk = Math.min(km.maxYuk, km.yuk + akis);
            km.model.yukOran(km.yuk / km.maxYuk);
            camur.yay(agiz.x, agiz.y - 0.2, agiz.z, 0, -1.2, 0, 3);
            if (km.yuk >= km.maxYuk - 0.05) bildir?.('Kamyon kasası doldu! Kamyona binip döküm alanına götür.');
          } else if (kazi.icinde(agiz.x, agiz.z, 2)) {
            kazi.dokAkis(agiz.x, agiz.y, agiz.z, akis, { vx: oy.x * 0.5, vy: -0.6, vz: oy.z * 0.5, yayilma: 2.4 });
          }
          hidroEtkin = true;
        }
        // dolu kovadan kaldırırken ya da hızlı giderken ağızdan arada birkaç top dökülür
        if (aktif.kovaYuk > aktif.maxYuk * 0.75 && (kolHiz > 0 || Math.abs(aktif.hiz) > 2.5) && Math.random() < dt * 6) {
          const ic = Y.kovaIcDunya(tmpK);
          kazi.kazSacilma?.(agiz.x + (Math.random() - 0.5) * 2.2 * oy.z, Math.max(agiz.y, ic.y), agiz.z - (Math.random() - 0.5) * 2.2 * oy.x, 2);
        }
        Y.tepeLamba.rotation.y += dt * 6;
      } else if (aktif.id === 'kepce') {
        const A = aktif.model.acilar;
        const j = g.basili.KeyJ ? 1 : 0, l = g.basili.KeyL ? 1 : 0;
        const ik = (g.basili.KeyI ? -1 : 0) + (g.basili.KeyK ? 1 : 0);
        const uo = (g.basili.KeyU ? -1 : 0) + (g.basili.KeyO ? 1 : 0);
        const nm = (g.basili.KeyN ? 1 : 0) + (g.basili.KeyM ? -1 : 0);
        if (j || l) { A.kabin += (j - l) * 1.15 * dt; hidroEtkin = true; }
        if (ik) { A.bom = Math.max(-0.55, Math.min(0.68, A.bom + ik * 0.85 * dt)); hidroEtkin = true; }
        if (uo) { A.arm = Math.max(-1.05, Math.min(0.55, A.arm + uo * 0.95 * dt)); hidroEtkin = true; }
        if (nm) { A.kova = Math.max(-0.95, Math.min(1.15, A.kova + nm * 1.45 * dt)); hidroEtkin = true; }
        // Sağ tık sürükleme: yatay = kabin, dikey = bom (Shift basılıyken arm); tekerlek = kova!
        if (g.fare.sagSurukle && (g.fare.sagDx || g.fare.sagDy)) {
          A.kabin -= g.fare.sagDx * 0.0055;
          if (g.basili.kos) A.arm = Math.max(-1.05, Math.min(0.55, A.arm + g.fare.sagDy * 0.0045));
          else A.bom = Math.max(-0.55, Math.min(0.68, A.bom + g.fare.sagDy * 0.0045));
          hidroEtkin = true;
        }
        if (g.fare.tekerlek) {
          A.kova = Math.max(-0.95, Math.min(1.15, A.kova - g.fare.tekerlek * 0.14));
          hidroEtkin = true;
        }
        aktif.model.eklemleriUygula();

        const kovaP = aktif.model.kovaDunyaKonum(tmpV);
        const kZemin = zeminY(kovaP.x, kovaP.z);
        const kasaP = makineler.kamyon.model.kasaDunyaKonum(tmpV2);
        const kasaMes = Math.hypot(kovaP.x - kasaP.x, kovaP.z - kasaP.z);
        kasaUstunde = kasaMes < 5.4;

        // TEK PARÇA KAYA: kova boş ve kapalıyken kayaya değince kavrar; M ya da kovayı açınca bırakır (kamyon kasasının üstündeyse kasaya)
        if (aktif.tasinan == null && aktif.kovaYuk < 0.3 && A.kova > 0.55) { const id = ocakK.kavra(kovaP.x, kovaP.y, kovaP.z, 0.6); if (id >= 0) { aktif.tasinan = id; bildir?.('Kaya kovada · kamyon kasasının üstüne getirip M ile bırak'); } }
        if (aktif.tasinan != null) {
          ocakK.tasi(aktif.tasinan, kovaP.x, kovaP.y + ocakK.yaricap(aktif.tasinan) * 0.75, kovaP.z);
          if (g.basili.KeyM || A.kova < -0.3) { ocakK.birak(aktif.tasinan, kasaUstunde ? makineler.kamyon.model : null); aktif.tasinan = null; }
        }
        if (aktif.tasinan == null && aktif.kovaYuk < aktif.maxYuk && ocakK.enYakin(kovaP.x, kovaP.y, kovaP.z) < 0.5) { // kova kayaya değdi: kayadan küre sökülür
          const v = ocakK.kaz(kovaP.x, kovaP.y, kovaP.z, 0.7, aktif.maxYuk - aktif.kovaYuk);
          if (v > 0) { aktif.kovaYuk = Math.min(aktif.maxYuk, aktif.kovaYuk + v); aktif.model.toprakOran(aktif.kovaYuk / aktif.maxYuk); hidroEtkin = true; }
        }
        // Kova yere değince kazar + taneli toprak saçılması (kazSacilma)
        if (aktif.tasinan == null && kovaP.y <= kZemin + 0.60 && aktif.kovaYuk < aktif.maxYuk && kazi.icinde(kovaP.x, kovaP.z, 2)) {
          const alinan = kazi.kaz(kovaP.x, kovaP.z, 2.2, 2.8 * dt);
          if (alinan > 0) {
            aktif.kovaYuk = Math.min(aktif.maxYuk, aktif.kovaYuk + alinan);
            aktif.model.toprakOran(aktif.kovaYuk / aktif.maxYuk);
            kazi.kazSacilma?.(kovaP.x, kZemin + 0.25, kovaP.z, 18);
            camur.yay(kovaP.x, kZemin, kovaP.z, 0, 1.7, 0, 3);
          }
        }
        // Kova açılınca (M veya fare tekerleği veya A.kova < -0.3) kamyon kasasına ya da yere taneli akışla (dokAkis) döker!
        if (aktif.kovaYuk > 0.05 && (g.basili.KeyM || A.kova < -0.30)) {
          const bosalt = Math.min(aktif.kovaYuk, 3.2 * dt);
          if (kasaUstunde && makineler.kamyon.yuk < makineler.kamyon.maxYuk) {
            aktif.kovaYuk -= bosalt;
            makineler.kamyon.yuk = Math.min(makineler.kamyon.maxYuk, makineler.kamyon.yuk + bosalt);
            makineler.kamyon.model.yukOran(makineler.kamyon.yuk / makineler.kamyon.maxYuk);
            kazi.kazSacilma?.(kasaP.x, Math.max(kasaP.y + 0.4, kovaP.y - 0.2), kasaP.z, 14);
            camur.yay(kasaP.x, kasaP.y + 0.7, kasaP.z, 0, -0.8, 0, 3);
            if (makineler.kamyon.yuk >= makineler.kamyon.maxYuk - 0.1) {
              bildir?.('Kamyon kasası doldu! Döküm alanına götürüp B ile dök.');
            }
          } else if (kazi.icinde(kovaP.x, kovaP.z, 2)) {
            aktif.kovaYuk -= bosalt;
            if (kazi.dokAkis) kazi.dokAkis(kovaP.x, Math.max(kZemin + 0.4, kovaP.y - 0.15), kovaP.z, bosalt, { vx: 0, vy: -1.4, vz: 0, yayilma: 0.45 });
            else kazi.dok(kovaP.x, kovaP.z, 2.4, bosalt);
            camur.yay(kovaP.x, kovaP.y - 0.3, kovaP.z, 0, -1.0, 0, 3);
          }
          aktif.model.toprakOran(aktif.kovaYuk / aktif.maxYuk);
        }
      } else if (aktif.id === 'dozer') {
        const rg = (g.basili.KeyR ? 1 : 0) - (g.basili.KeyG ? 1 : 0);
        if (rg) {
          aktif.model.bicakAyarla(aktif.model.bicakYuk + rg * 0.65 * dt);
          hidroEtkin = true;
        }
        if (aktif.model.bicakYuk < 0.16 && aktif.hiz > 0.35) {
          const bp = aktif.model.bicakDunyaKonum(tmpV);
          if (kazi.icinde(bp.x, bp.z, 3)) {
            const itilen = kazi.it(bp.x, bp.z, fx, fz, 3.9, 0.22 * dt * 6);
            if (itilen > 0.01) {
              aktif.bicakToprak = Math.min(1, aktif.bicakToprak + dt * 1.4);
              kazi.kazSacilma?.(bp.x + fx * 0.5, zeminY(bp.x, bp.z) + 0.25, bp.z + fz * 0.5, 10);
              camur.yay(bp.x + fx * 0.8, zeminY(bp.x, bp.z), bp.z + fz * 0.8, fx * 1.6, 1.3, fz * 1.6, 3);
            }
          }
        } else {
          aktif.bicakToprak = Math.max(0, aktif.bicakToprak - dt * 1.8);
        }
        aktif.model.toprakYiginOran(aktif.bicakToprak);
      } else if (aktif.id === 'kamyon') {
        if (g.tusuAldi('KeyB')) aktif.damperAcik = !aktif.damperAcik;
        const hedefAci = aktif.damperAcik ? 0.80 : 0;
        if (Math.abs(hedefAci - aktif.model.damperAci) > 0.01) {
          aktif.model.damperAyarla(aktif.model.damperAci + Math.sign(hedefAci - aktif.model.damperAci) * 0.72 * dt);
          hidroEtkin = true;
        }
        if (aktif.model.damperAci > 0.34 && aktif.yuk > 0.05) {
          const dokMik = Math.min(aktif.yuk, 4.6 * dt);
          const ap = aktif.model.arkaDokumKonum(tmpV);
          const azY = zeminY(ap.x, ap.z);
          if (kazi.icinde(ap.x, ap.z, 3)) {
            if (kazi.dokAkis) kazi.dokAkis(ap.x, Math.max(azY + 0.45, ap.y), ap.z, dokMik, { vx: -fx * 1.9, vy: -1.1, vz: -fz * 1.9, yayilma: 0.72 });
            else kazi.dok(ap.x, ap.z, 3.0, dokMik);
          }
          aktif.yuk -= dokMik;
          aktif.model.yukOran(aktif.yuk / aktif.maxYuk);
          // Akan toprak parçacıkları + toz bulutu
          camur.yay(ap.x, Math.max(azY + 0.3, ap.y), ap.z, -fx * 1.6, -0.4, -fz * 1.6, 5);

          const dAlan = donati.dokumAlani;
          if (Math.hypot(ap.x - dAlan.x, ap.z - dAlan.z) < dAlan.r) {
            aktif.dokulenAlan += dokMik;
            toplamTasinan += dokMik;
            if (aktif.yuk <= 0.1 && aktif.dokulenAlan >= 1.5) {
              const kazanc = Math.round(aktif.dokulenAlan * 55);
              aktif.dokulenAlan = 0;
              toplamKazanc += kazanc;
              paraEkle?.(kazanc);
              bildir?.(`Şantiye dökümü tamamlandı! +${kazanc} ₺ (Toplam ${toplamTasinan.toFixed(1)} m³)`);
            }
          }
        }
      }

      hudSayac += dt;
      if (hudSayac > 0.15) { hudSayac = 0; hudGuncelle(); }

      aktif.model.surucu?.guncelle(don, dt); // koltukta oyuncunun kendisi: eller direksiyonda ya da kumanda kollarında
      c.ses.dizelGuncelle(Math.min(1, Math.abs(aktif.hiz) / 10 + (hidroEtkin ? 0.45 : 0)), true);
      c.ses.hidrolikGuncelle(hidroEtkin);

      if (!g.fare.surukle && (kabinKam || ((aktif.id === 'kamyon' || aktif.id === 'yukleyici' || aktif.id === 'silindir') && Math.abs(aktif.hiz) > 0.6))) { // dururken kamera serbest (etrafından bakılır)
        let fark = aktif.yon + (aktif.id === 'kepce' ? aktif.model.acilar.kabin : 0) - kamYon; // kepçede bakış dönen kabini izler
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        kamYon += fark * Math.min(1, dt * (kabinKam ? 6.0 : 3.0));
      }
    },

    kamera(c, dt) {
      if (!aktif) return;
      const { THREE: T, kamera } = c;
      let K = KAMERALAR[kamKipi];
      if (K.kabin && !aktif.model.kabinGoz) { kamKipi = 0; K = KAMERALAR[0]; }
      const kabin = !!K.kabin;
      if (kabin !== kabinKam) { // kabin içinden: sürücünün yalnız kolları ve elleri görünür, yakın kesme düzlemi küçük
        kabinKam = kabin;
        aktif.model.surucu?.icGorunum(kabin);
        if (kabin) { eskiNear = kamera.near; kamera.near = 0.2; } else if (eskiNear !== null) { kamera.near = eskiNear; eskiNear = null; }
        kamera.updateProjectionMatrix();
      }
      if (kabin) {
        const goz = aktif.model.kabinGoz(tmpK), yaw = kamYon, pitch = -0.1 - (kamEgim - 0.28) * 0.9;
        if (Math.abs(kamera.fov - 72) > 0.05) { kamera.fov = 72; kamera.updateProjectionMatrix(); }
        kamera.position.copy(goz);
        kamera.lookAt(goz.x + Math.sin(yaw) * Math.cos(pitch) * 10, goz.y + Math.sin(pitch) * 10, goz.z + Math.cos(yaw) * Math.cos(pitch) * 10);
        kamPos = null;
        return;
      }
      if (Math.abs(kamera.fov - 60) > 0.05) {
        kamera.fov += (60 - kamera.fov) * Math.min(1, dt * 6);
        kamera.updateProjectionMatrix();
      }
      const yatay = Math.cos(kamEgim) * K.geri;
      const hx = aktif.x - Math.sin(kamYon) * yatay;
      const hz = aktif.z - Math.cos(kamYon) * yatay;
      let hy = aktif.y + K.bakYuk + Math.sin(kamEgim) * K.geri + (K.yuk - K.bakYuk) * 0.35;
      hy = Math.max(hy, zeminY(hx, hz) + 1.2);
      if (!kamPos) { kamPos = new T.Vector3(hx, hy, hz); ilkKare = true; }
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new T.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 8));
      kamPos.y = Math.max(kamPos.y, zeminY(kamPos.x, kamPos.z) + 1.0);
      kamera.position.copy(kamPos);
      kamera.lookAt(aktif.x, aktif.y + K.bakYuk, aktif.z);
    },

    konum() {
      if (!aktif) return { x: merkez.x, y: zeminY(merkez.x, merkez.z), z: merkez.z, yon: 0, hiz: 0, vites: 'Şantiye', rpm: 0 };
      const ek = aktif.id === 'silindir'
        ? `Silindir · ${Math.round(aktif.alan)} m²`
        : aktif.id === 'yukleyici'
        ? `Yükleyici · ${aktif.kovaYuk.toFixed(1)} m³`
        : aktif.id === 'kepce'
        ? `Kepçe · ${aktif.kovaYuk.toFixed(1)} m³`
        : aktif.id === 'kamyon'
          ? `Kamyon · %${Math.round((aktif.yuk / aktif.maxYuk) * 100)}`
          : 'Dozer';
      return { x: aktif.x, y: aktif.y, z: aktif.z, yon: aktif.yon, hiz: Math.abs(aktif.hiz), vites: ek, rpm: 0 };
    },
  };
}
