// Binek kipi ve Eli / 1. Kamp At Çiftliği (#51):
//   - Çeşitli don ve desenlerde atlar (doru/kır/yağız/al, sakar/seki), katırlar ve eşekler (80 m uzakta canlandırma durur)
//   - Yumuşak binme/inme geçişi, dörtnalada toz parçacıkları, WebAudio kişneme/horlama/anırma/toprak-taş nal/eyer sesleri
//   - Besleme (yemlik), su verme (suluk), tımar/fırçalama, sevgi göstergesi ve at adı seçimi (localStorage kayıtlı)
//   - Eli At Yarışı / Tur Parkuru (8 bayraklı kapı, süre ve ₺ ödülü), Katırla 2. Kamp ikmal görevi (500 ₺),
//     Ağrı Dağı fotoğraf noktası (Büyük ve Küçük Ağrı manzarası).
import * as THREE from '../lib/three.module.js';
import { binekOlustur } from '../binek.js';
import { DAG_NOKTALAR, AT_YERI } from '../dag.js';
import { parkurKapilari } from '../dag-yerleri.js';
import { biniciKur } from '../gezi-surucu.js';
import { hayvanSesiKur } from '../ses-hayvan.js';
import { govdeIlerle, govdeDon, onden, dolanKur } from '../govde-engel.js'; // kayaların içinden geçmesin

const KAMERALAR = [
  { geri: 5.8, yuk: 2.6, bakYuk: 1.85 },
  { geri: 10.2, yuk: 4.4, bakYuk: 1.95 },
];

const GOVDE = [0.95, 0.1, -0.75], GOVDE_R = 0.42, dolan = dolanKur(); // kayaya çarpan noktalar: göğüs, karın, sağrı (m) ve gövdenin yarı eni

// binek türü → satın alınacak hak (at: 'at'; eşek ve katır: 'esek')
const binekIs = (b) => (b.tur === 'at' ? 'at' : 'esek');
const AT_ADLARI = ['Rüzgâr', 'Doru', 'Kırat', 'Ağrı', 'Şahbaz', 'Yıldız', 'Poyraz', 'Bozkır', 'Alaca', 'Karayel'];
const KAYIT_AD = 'agrida_binek_v1';

function binekKayitOku() {
  if (typeof localStorage === 'undefined') return {};
  try { return JSON.parse(localStorage.getItem(KAYIT_AD) || '{}') || {}; } catch { return {}; }
}
function binekKayitYaz(v) {
  if (typeof localStorage === 'undefined') return;
  try { localStorage.setItem(KAYIT_AD, JSON.stringify(v)); } catch {}
}

// Dörtnala toz parçacıkları (ön-ısınmalı hafif havuz → sıfır takılma)
function nalTozuOlustur(adet = 80) {
  const pos = new Float32Array(adet * 3);
  const vel = new Float32Array(adet * 3);
  const omur = new Float32Array(adet);
  for (let i = 0; i < adet; i++) pos[i * 3 + 1] = -9999;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  let tex = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 32;
    const x = cv.getContext('2d');
    const g = x.createRadialGradient(16, 16, 2, 16, 16, 15);
    g.addColorStop(0, 'rgba(202,178,142,0.88)');
    g.addColorStop(0.6, 'rgba(176,152,118,0.42)');
    g.addColorStop(1, 'rgba(176,152,118,0)');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    tex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.PointsMaterial({ color: '#c8b08c', map: tex, size: 0.95, transparent: true, opacity: 0.72, depthWrite: false });
  const points = new THREE.Points(geo, m);
  points.frustumCulled = false;
  let sira = 0, etkin = false;
  return {
    points,
    yay(x, y, z, vx, vz, say = 2) {
      etkin = true;
      for (let k = 0; k < say; k++) {
        const i = sira; sira = (sira + 1) % adet;
        pos[i * 3] = x + (Math.random() - 0.5) * 0.5;
        pos[i * 3 + 1] = y + 0.12 + Math.random() * 0.15;
        pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.5;
        vel[i * 3] = vx + (Math.random() - 0.5) * 1.4;
        vel[i * 3 + 1] = 0.65 + Math.random() * 0.85;
        vel[i * 3 + 2] = vz + (Math.random() - 0.5) * 1.4;
        omur[i] = 0.45 + Math.random() * 0.40;
      }
    },
    guncelle(dt) {
      if (!etkin) return;
      let canli = 0;
      for (let i = 0; i < adet; i++) {
        if (omur[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
        omur[i] -= dt;
        vel[i * 3 + 1] -= 1.4 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        canli++;
      }
      geo.attributes.position.needsUpdate = true;
      if (canli === 0) etkin = false;
    },
  };
}

// Eli çayırında 8 bayraklı at yarışı / tur parkuru noktaları
function parkurNoktalari(zemin) {
  const ex = DAG_NOKTALAR.eli.x, ez = DAG_NOKTALAR.eli.z;
  const ham = [
    [ex + 24, ez + 16], [ex + 54, ez + 12], [ex + 76, ez - 18], [ex + 58, ez - 56],
    [ex + 18, ez - 72], [ex - 22, ez - 52], [ex - 30, ez - 12], [ex + 8,  ez + 18],
  ];
  return ham.map(([x, z]) => ({ x, z, y: zemin.y(x, z) }));
}

export function binekKipiKur(ctx) {
  const { THREE: T, sahne, zemin, etkilesim } = ctx;
  const grup = new T.Group();
  grup.name = 'dag_binekler';
  sahne.add(grup);

  const hayvanSes = hayvanSesiKur(ctx.ses);
  const binici = biniciKur(); // seçili GLB karakter eyerde: ayaklar üzengide, eller dizginde (yoksa eski çizim karakteri)
  let donYum = 0;
  const kayit = binekKayitOku();

  // Çeşitli donlar ve desenler: doru (sakar-seki), kır (seki), yağız (sakar), al, katırlar, eşekler
  const BINEK_YERLERI = [
    { id: 'eli-doru',    tur: 'at',    renk: '#6b351d', desen: 'sakar-seki', ad: 'Doru',   x: DAG_NOKTALAR.eli.x + 6.2,          z: DAG_NOKTALAR.eli.z + 6.5,           yon: -0.4 },
    { id: 'eli-kir',     tur: 'at',    renk: '#bcbab4', desen: 'seki',       ad: 'Kırat',  x: DAG_NOKTALAR.eli.x + 12.5,         z: DAG_NOKTALAR.eli.z + 7.2,           yon: -1.1 },
    { id: 'eli-yagiz',   tur: 'at',    renk: '#232022', desen: 'sakar',      ad: 'Karayel', x: DAG_NOKTALAR.eli.x + 16.0,        z: DAG_NOKTALAR.eli.z + 1.8,           yon: -1.8 },
    { id: 'eli-katir',   tur: 'katir', renk: '#5b3f2e', desen: null,         ad: 'Dağ Katırı', x: DAG_NOKTALAR.eli.x + 8.6,      z: DAG_NOKTALAR.eli.z + 3.4,           yon: -0.6 },
    { id: 'eli-esek',    tur: 'esek',  renk: '#837f78', desen: null,         ad: 'Boz Eşek',   x: DAG_NOKTALAR.eli.x + 15.2,     z: DAG_NOKTALAR.eli.z + 9.4,           yon: -2.2 },
    { id: 'kamp1-at',    tur: 'at',    renk: '#8b4322', desen: 'sakar',      ad: 'Alaca',  x: DAG_NOKTALAR.kamp1.x + 11.2,       z: DAG_NOKTALAR.kamp1.z + 2.2,         yon: -0.5 },
    { id: 'kamp1-katir', tur: 'katir', renk: '#614635', desen: null,         ad: 'İkmal Katırı', x: DAG_NOKTALAR.kamp1.x + 13.8, z: DAG_NOKTALAR.kamp1.z + 0.8,         yon: -0.35 },
    { id: 'kamp1-esek',  tur: 'esek',  renk: '#75716b', desen: null,         ad: 'Kamp Eşeği',   x: DAG_NOKTALAR.kamp1.x + 16.0,  z: DAG_NOKTALAR.kamp1.z - 1.4,         yon: -0.2 },
    { id: 'ka-katir',    tur: 'katir', renk: '#5a4132', desen: null,         ad: 'Etek Katırı',  x: DAG_NOKTALAR.kucukAgriEtek.x + 5, z: DAG_NOKTALAR.kucukAgriEtek.z - 2, yon: 0.6 },
  ];

  const binekler = BINEK_YERLERI.map((b) => {
    const model = binekOlustur(b.tur, b.renk, { desen: b.desen, yuklu: false });
    const y = zemin.y(b.x, b.z);
    model.grup.position.set(b.x, y, b.z);
    model.grup.rotation.y = b.yon;
    grup.add(model.grup);

    const k = kayit[b.id] || {};
    const veri = {
      ...b,
      y,
      egim: 0,
      model,
      ozelAd: typeof k.ad === 'string' && k.ad ? k.ad : b.ad,
      sevgi: Number.isFinite(k.sevgi) ? Math.max(0, Math.min(100, k.sevgi)) : 45,
      yuklu: false,
    };

    const ekYazi = () => `F · ${model.ad === 'At' ? 'Ata' : model.ad === 'Katır' ? 'Katıra' : 'Eşeğe'} bin (${veri.ozelAd})`;
    const etk = {
      id: `bin-${b.id}`,
      x: () => veri.x,
      z: () => veri.z,
      r: 4.0,
      yazi: (c) => (c.ekonomi && !c.ekonomi.isAcikMi(binekIs(veri)) ? `F · ${veri.ozelAd} (${c.ekonomi.fiyat(binekIs(veri)).toLocaleString('tr-TR')} ₺)` : ekYazi()),
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: (c) => { if (c.ekonomi && !c.ekonomi.kilitBildir(binekIs(veri))) return; c.kip.gec('binek', { binek: veri }); }, // at / eşek satın alınmadan binilmez
    };
    veri._etk = etk;
    veri._yaziYenile = () => {}; // yazı etkileşimde işlevden okunur (ad değişince kendiliğinden güncel)
    etkilesim.ekle(etk);
    return veri;
  });

  // ---- Binek HUD (at adı, sevgi çubuğu, yarış/görev durumu; telefonda da kompakt) ----
  let hudEl = null, hudAdEl = null, hudSevgiDolgu = null, hudSevgiYazi = null, hudGorevEl = null;
  function hudKur() {
    if (hudEl || typeof document === 'undefined') return;
    const st = document.createElement('style');
    st.textContent = `
      #binekHud{position:fixed;top:46px;left:10px;display:none;flex-direction:column;gap:5px;background:rgba(24,20,17,0.88);border:1px solid rgba(226,183,74,0.55);border-radius:8px;padding:7px 10px;color:#f2ead9;font:12px/1.3 system-ui,sans-serif;z-index:7;min-width:190px;max-width:260px}
      #binekHud .bhUst{display:flex;align-items:center;justify-content:space-between;gap:8px}
      #binekHud b{color:#e2b74a;font-size:13px}
      #binekHud button{background:rgba(226,183,74,0.18);color:#ffe7a8;border:1px solid rgba(226,183,74,0.45);border-radius:5px;padding:3px 8px;font:700 11px system-ui,sans-serif;cursor:pointer;min-height:28px}
      html.dok-acik #binekHud button{min-height:36px;padding:4px 10px}
      #binekHud .bhBar{height:6px;background:rgba(255,255,255,0.14);border-radius:4px;overflow:hidden;margin-top:2px}
      #binekHud .bhDolgu{height:100%;background:linear-gradient(90deg,#d9534f,#f0b24a,#5fd47a);transition:width .25s}
      #binekHud .bhGorev{font-size:11.5px;color:#ffe6a0;border-top:1px solid rgba(255,255,255,0.1);padding-top:4px;display:none}
    `;
    document.head.appendChild(st);
    hudEl = document.createElement('div');
    hudEl.id = 'binekHud';
    hudEl.innerHTML = `
      <div class="bhUst"><b id="bhAd">Doru</b><button type="button" id="bhAdBtn">Ad Değiştir</button></div>
      <div><span id="bhSevgiYazi">Sevgi %45</span><div class="bhBar"><div class="bhDolgu" id="bhDolgu" style="width:45%"></div></div></div>
      <div class="bhGorev" id="bhGorev"></div>
    `;
    document.body.appendChild(hudEl);
    hudAdEl = hudEl.querySelector('#bhAd');
    hudSevgiYazi = hudEl.querySelector('#bhSevgiYazi');
    hudSevgiDolgu = hudEl.querySelector('#bhDolgu');
    hudGorevEl = hudEl.querySelector('#bhGorev');
    hudEl.querySelector('#bhAdBtn').addEventListener('click', () => adDegistir());
  }

  let aktif = null;
  let yakinBinek = null;
  let sonBildir = (c, m) => c.hud?.bildir?.(m) ?? c.oyunUi?.bildir?.(m);
  let odulVer = (c, tutar, acik) => {
    if (c.oyunUi?.paraEkle) c.oyunUi.paraEkle(tutar, acik);
    else sonBildir(c, `${acik} (+${tutar} ₺)`);
  };

  function kayitGuncelle(b) {
    if (!b) return;
    kayit[b.id] = { ad: b.ozelAd, sevgi: Math.round(b.sevgi) };
    binekKayitYaz(kayit);
  }

  function adDegistir() {
    const hedef = aktif ?? yakinBinek;
    if (!hedef) return;
    const i = AT_ADLARI.indexOf(hedef.ozelAd);
    hedef.ozelAd = AT_ADLARI[(i + 1) % AT_ADLARI.length];
    hedef._yaziYenile?.();
    kayitGuncelle(hedef);
    if (hedef.tur === 'esek') hayvanSes.anirma(0);
    else hayvanSes.horlama(0);
    hudGuncelle();
  }

  function sevgiArtir(b, artis, c, mesaj) {
    if (!b) return;
    const once = b.sevgi;
    b.sevgi = Math.min(100, b.sevgi + artis);
    kayitGuncelle(b);
    if (b.tur === 'esek') hayvanSes.anirma(0);
    else if (b.sevgi >= 80 || (once < 80 && b.sevgi >= 80)) hayvanSes.kisneme(0);
    else hayvanSes.horlama(0);
    sonBildir(c, `${mesaj} · ${b.ozelAd} Sevgi %${Math.round(b.sevgi)}`);
    hudGuncelle();
  }

  // ---- Bakım etkileşimleri: Yemlikte besle, Sulukta su ver, Tımarla ----
  const enYakinHayvan = (px, pz, maxR = 14) => {
    let en = null, d = maxR;
    for (const b of binekler) {
      const m = Math.hypot(b.x - px, b.z - pz);
      if (m < d) { d = m; en = b; }
    }
    return en;
  };

  for (const [id, yer] of [['eli-yem', AT_YERI.eliYemlik], ['k1-yem', AT_YERI.kamp1Yemlik]]) {
    etkilesim.ekle({
      id, x: yer.x, z: yer.z, r: 4.5,
      yazi: 'F · Atı besle (Yemlik)',
      kosul: (c) => (c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'binek') && !!(aktif ?? enYakinHayvan(yer.x, yer.z, 18)),
      eylem: (c) => {
        const b = aktif ?? enYakinHayvan(yer.x, yer.z, 18);
        hayvanSes.yemeSesi();
        sevgiArtir(b, 20, c, 'Taze saman verildi');
      },
    });
  }
  for (const [id, yer] of [['eli-su', AT_YERI.eliSuluk], ['k1-su', AT_YERI.kamp1Suluk]]) {
    etkilesim.ekle({
      id, x: yer.x, z: yer.z, r: 4.5,
      yazi: 'F · Ata su ver (Suluk)',
      kosul: (c) => (c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'binek') && !!(aktif ?? enYakinHayvan(yer.x, yer.z, 18)),
      eylem: (c) => {
        const b = aktif ?? enYakinHayvan(yer.x, yer.z, 18);
        hayvanSes.yemeSesi();
        sevgiArtir(b, 15, c, 'Serin dağ suyu içti');
      },
    });
  }
  // Yaya iken seyis yakınında atı tımarla/fırçala
  etkilesim.ekle({
    id: 'seyis-timar',
    x: AT_YERI.eliSeyis.x + 1.8, z: AT_YERI.eliSeyis.z + 1.5, r: 4.2,
    yazi: 'F · Atı tımarla (Fırçala)',
    kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: (c) => {
      const b = enYakinHayvan(AT_YERI.eliSeyis.x, AT_YERI.eliSeyis.z, 18);
      hayvanSes.timarSesi();
      sevgiArtir(b, 25, c, 'Fırçalandı ve mutlu oldu');
    },
  });

  // ---- Eli At Yarışı / Tur Parkuru (8 bayraklı kapı + süre + 350 ₺ ödül) ----
  const parkur = parkurNoktalari(zemin);
  const parkurGrup = new T.Group();
  parkurGrup.visible = false;
  sahne.add(parkurGrup);
  const halkaM = new T.MeshBasicMaterial({ color: '#f4c03e', side: T.DoubleSide, transparent: true, opacity: 0.78 });
  const hedefHalka = new T.Mesh(new T.RingGeometry(2.8, 3.6, 24).rotateX(-Math.PI / 2), halkaM);
  parkurGrup.add(hedefHalka);
  parkurGrup.add(parkurKapilari(parkur, zemin)); // 8 kapı: boyalı direk, kilim desenli bez (dag-yerleri.js), tek çizim

  let yaris = null; // { kapi: 0, sure: 0 }
  const yarisEtk = {
    id: 'at-yarisi-baslat',
    x: AT_YERI.eliSeyis.x, z: AT_YERI.eliSeyis.z, r: 5.5,
    yazi: () => (yaris ? 'F · At yarışını iptal et' : 'F · At yarışı / tur parkuru (350 ₺)'),
    kosul: (c) => c.kip.aktifAd === 'binek' || c.kip.aktifAd === 'yaya',
    eylem: (c) => {
      if (yaris) {
        yaris = null; parkurGrup.visible = false;
        sonBildir(c, 'At yarışı iptal edildi.');
        hudGuncelle();
        return;
      }
      if (c.kip.aktifAd !== 'binek') {
        if (c.ekonomi && !c.ekonomi.kilitBildir('at')) return; // at yarışı için at lazım
        c.kip.gec('binek', { binek: binekler[0] });
      }
      yaris = { kapi: 0, sure: 0 };
      parkurGrup.visible = true;
      hedefHalka.position.set(parkur[0].x, parkur[0].y + 0.35, parkur[0].z);
      hayvanSes.kisneme(0);
      sonBildir(c, 'At yarışı başladı! Altın halkalı 8 kapıdan geç.');
      hudGuncelle();
    },
  };
  etkilesim.ekle(yarisEtk);

  // ---- Katırla 2. Kamp'a Malzeme Taşıma Görevi (500 ₺) ----
  let ikmal = null; // { binek }
  const ikmalHalka = new T.Mesh(
    new T.RingGeometry(3.2, 4.2, 24).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: '#4cd964', side: T.DoubleSide, transparent: true, opacity: 0.78 }),
  );
  ikmalHalka.position.set(DAG_NOKTALAR.kamp2.x, zemin.y(DAG_NOKTALAR.kamp2.x, DAG_NOKTALAR.kamp2.z) + 0.45, DAG_NOKTALAR.kamp2.z);
  ikmalHalka.visible = false; ikmalHalka.frustumCulled = false; // ornek.js uzakGizleGuncelle kökteki ağların görünürlüğünü yazar: görev yokken halka açılmasın
  sahne.add(ikmalHalka);

  const eliKatir = binekler.find((b) => b.id === 'eli-katir');
  const ikmalEtk = {
    id: 'katir-ikmal',
    x: () => eliKatir.x - 1.4, z: () => eliKatir.z - 1.4, r: 4.5,
    yazi: () => (ikmal ? 'F · İkmal görevini iptal et' : 'F · Katıra yük bağla → 2. Kamp (500 ₺)'),
    kosul: (c) => (c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'binek') && !yaris,
    eylem: (c) => {
      if (ikmal) {
        ikmal.binek.yuklu = false;
        ikmal.binek.model.yukAyarla(false);
        ikmal = null;
        ikmalHalka.visible = false;
        sonBildir(c, '2. Kamp ikmal görevi iptal edildi.');
        hudGuncelle();
        return;
      }
      if (c.ekonomi && !c.ekonomi.kilitBildir('esek')) return; // katır ikmali için eşek/katır lazım
      eliKatir.yuklu = true;
      eliKatir.model.yukAyarla(true);
      ikmal = { binek: eliKatir };
      ikmalHalka.visible = true;
      if (c.kip.aktifAd !== 'binek' || aktif !== eliKatir) {
        c.kip.gec('binek', { binek: eliKatir });
      }
      hayvanSes.horlama(0);
      sonBildir(c, 'Dağ malzemeleri katıra bağlandı! 2. Kamp\'a (4.200 m) ulaştır.');
      hudGuncelle();
    },
  };
  etkilesim.ekle(ikmalEtk);

  // ---- Fotoğraf Noktası: Ağrı Dağı Manzarası ----
  let fotoSure = 0;
  etkilesim.ekle({
    id: 'agri-foto-noktasi',
    x: AT_YERI.eliFoto.x, z: AT_YERI.eliFoto.z, r: 4.8,
    yazi: 'F · Fotoğraf noktası: Ağrı Dağı manzarası',
    kosul: (c) => c.kip.aktifAd === 'yaya' || c.kip.aktifAd === 'binek',
    eylem: (c) => {
      fotoSure = 3.6;
      sonBildir(c, 'Ağrı Dağı ve Küçük Ağrı manzarası · P ile fotoğraf kaydedebilirsin!');
    },
  });

  // Binekten inme etkileşimi (yumuşak iniş)
  etkilesim.ekle({
    id: 'binekten-in',
    x: (c) => c.kip.konum().x,
    z: (c) => c.kip.konum().z,
    r: 10,
    yazi: 'F · İn',
    kosul: (c) => c.kip.aktifAd === 'binek',
    eylem: (c) => {
      if (!aktif) return;
      hayvanSes.eyerGicirtisi(0);
      const sx = aktif.x + Math.cos(aktif.yon) * 1.45;
      const sz = aktif.z - Math.sin(aktif.yon) * 1.45;
      c.kip.gec('yaya', { x: sx, z: sz, yon: aktif.yon });
    },
  });

  const toz = nalTozuOlustur(80);
  sahne.add(toz.points);

  let hiz = 0, vy = 0, havada = false, urkme = 0;
  let binisGecis = 0; // 0..1 yumuşak binme geçişi
  let kamYon = 0, kamEgim = 0.24, kameraKipi = 0, ilkKare = true, kamPos = null;
  let ortamSesSayac = 6;
  const yuzey = (c, px, pz) => (c.zemin.yuzeyY ? c.zemin.yuzeyY(px, pz) : c.zemin.y(px, pz));

  function hudGuncelle() {
    if (!hudEl) return;
    const hedef = aktif ?? yakinBinek;
    if (!hedef) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    hudAdEl.textContent = `${hedef.ozelAd} (${hedef.model.ad})`;
    hudSevgiYazi.textContent = `♥ Sevgi %${Math.round(hedef.sevgi)}`;
    hudSevgiDolgu.style.width = `${Math.round(hedef.sevgi)}%`;
    if (yaris) {
      hudGorevEl.style.display = 'block';
      hudGorevEl.textContent = `At Yarışı · Kapı ${yaris.kapi + 1}/${parkur.length} · ${yaris.sure.toFixed(1)} sn`;
    } else if (ikmal) {
      const m = Math.round(Math.hypot(DAG_NOKTALAR.kamp2.x - ikmal.binek.x, DAG_NOKTALAR.kamp2.z - ikmal.binek.z));
      hudGorevEl.style.display = 'block';
      hudGorevEl.textContent = `2. Kamp İkmal · Kalan ${m} m`;
    } else {
      hudGorevEl.style.display = 'none';
    }
  }

  return {
    ad: 'binek',
    grup,
    binekler,

    gir(c, veri) {
      hudKur();
      aktif = veri?.binek ?? binekler[0];
      hiz = 0; vy = 0; havada = false;
      binisGecis = 0;
      kamYon = aktif.yon;
      kamEgim = 0.24;
      ilkKare = true;
      hayvanSes.eyerGicirtisi(0);
      if (aktif.tur === 'esek') hayvanSes.anirma(0);
      else if (aktif.sevgi >= 70) hayvanSes.kisneme(0);
      else hayvanSes.horlama(0);

      const kar = c.yaya?.karakter;
      if (kar) {
        kar.grup.visible = true;
        kar.animasyon(0, { hiz: 0, binici: true });
      }
      c.hud.ipucuAyarla(
        '<kbd>W</kbd><kbd>S</kbd> yürü/tırıs · <kbd>Shift</kbd> dörtnala · <kbd>A</kbd><kbd>D</kbd> dön · <kbd>Boşluk</kbd> sıçra<br>' +
        '<kbd>N</kbd> at adı · <kbd>C</kbd> açı · <kbd>F</kbd> in / etkileşim · <kbd>H</kbd> harita',
      );
      hudGuncelle();
    },

    cik(c) {
      if (aktif) aktif.model.animasyon(0.1, { hiz: 0, mesafe: 0 });
      aktif = null;
      binici.gizle();
      const kar = c.yaya?.karakter;
      if (kar) kar.grup.visible = false;
      hudGuncelle();
    },

    guncelle(c, dt) {
      const k = c.kip.konum();
      // 80 m mesafe elemesiyle boşta duran binekleri canlandır + yakındakini HUD için bul
      yakinBinek = null;
      let enD = 12;
      for (const b of binekler) {
        const d = Math.hypot(b.x - k.x, b.z - k.z);
        if (d < enD) { enD = d; yakinBinek = b; }
        if (b !== aktif) b.model.animasyon(dt, { hiz: 0, mesafe: d, otlan: true });
      }
      if (yakinBinek && !hudEl) hudKur();
      if (!aktif) hudGuncelle();

      // Uzakta otlayan hayvanların arada bir sesi (uzaklığa göre kısılır)
      ortamSesSayac -= dt;
      if (ortamSesSayac <= 0) {
        ortamSesSayac = 9 + Math.random() * 12;
        let enYakin = null, md = 78;
        for (const b of binekler) {
          if (b === aktif) continue;
          const d = Math.hypot(b.x - k.x, b.z - k.z);
          if (d < md) { md = d; enYakin = b; }
        }
        if (enYakin) {
          if (enYakin.tur === 'esek') hayvanSes.anirma(md);
          else if (Math.random() < 0.45) hayvanSes.kisneme(md);
          else hayvanSes.horlama(md);
        }
      }

      toz.guncelle(dt);
      if (fotoSure > 0) fotoSure = Math.max(0, fotoSure - dt);
      if (!aktif) return;

      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.tusuAldi('KeyN')) adDegistir();
      if (g.fare.surukle) {
        kamYon -= g.fare.dx * 0.006;
        kamEgim = Math.max(-0.2, Math.min(1.0, kamEgim + g.fare.dy * 0.005));
      }

      // Yumuşak binme geçişi (~0.38 sn)
      if (binisGecis < 1) binisGecis = Math.min(1, binisGecis + dt * 2.6);

      const ileri = (g.basili.gaz ? 1 : 0) - (g.basili.fren ? 1 : 0);
      const don = (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0);
      const kos = !!g.basili.kos;

      const donHiz = hiz > 6 ? 1.55 : 2.15;
      aktif.yon = govdeDon(c.engelIt, aktif.x, aktif.z, aktif.yon, aktif.yon + don * donHiz * dt, GOVDE, GOVDE_R);
      if (!g.fare.surukle) {
        let fark = aktif.yon - kamYon;
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        kamYon += fark * Math.min(1, dt * 3.5);
      }

      const fx = Math.sin(aktif.yon), fz = Math.cos(aktif.yon);
      const y0 = yuzey(c, aktif.x, aktif.z);
      const y1 = yuzey(c, aktif.x + fx * 1.4, aktif.z + fz * 1.4);
      const egim = (y1 - y0) / 1.4;
      aktif.egim += (Math.atan2(y1 - y0, 1.4) - aktif.egim) * Math.min(1, dt * 8);

      // 3 ayrı yürüyüş hızı: yürüme, tırıs ve dörtnala (sevgi yüksekse at biraz daha çevik!)
      const m = aktif.model;
      const sevgiCarpan = 1 + (aktif.sevgi / 100) * 0.08;
      let hedefHiz = 0;
      if (ileri > 0) {
        hedefHiz = (kos ? m.hizDortnala : m.hizTiris) * sevgiCarpan;
        if (egim > 1.05) hedefHiz = 0;
        else if (egim > 0.35) hedefHiz *= Math.max(0.42, 1 - (egim - 0.35) * 0.65);
      } else if (ileri < 0) {
        hedefHiz = -2.2;
      }

      hiz += (hedefHiz - hiz) * Math.min(1, dt * (ileri !== 0 ? 4.2 : 5.8));
      if (Math.abs(hiz) < 0.04 && ileri === 0) hiz = 0;

      // Kaya: gövde içine giremez. Önden gelince durur, yandan değince sıyırır; dizgine dokunulmuyorsa hayvan kayanın yanından kendisi dolanır
      const adim = Math.abs(hiz) > 0.01 ? hiz * dt : 0;
      const e = govdeIlerle(c.engelIt, aktif.x, aktif.z, fx * adim, fz * adim, fx, fz, GOVDE, GOVDE_R, (px, pz) => (c.zemin.icinde ? c.zemin.icinde(px, pz, 55) : c.zemin.yakin.icinde(px, pz, 55)) && !c.d.dizin.icinde(px, pz));
      aktif.x = e.x;
      aktif.z = e.z;
      urkme = Math.max(0, urkme - dt);
      if (don) dolan.birak(); else dolan.gec(dt);
      if (e.sinir) hiz *= -0.2;
      else if (e.carpti && adim) {
        const yn = Math.sign(hiz), d = onden(fx * yn, fz * yn, e.nx, e.nz);
        if (d > 0.6 && Math.abs(hiz) > 4 && !urkme) { hayvanSes.horlama(0); urkme = 2; }
        hiz += (yn * Math.min(Math.abs(hiz), Math.abs(hedefHiz) * (1 - d)) - hiz) * Math.min(1, dt * 14);
        if (ileri > 0 && don === 0 && d > 0.05) {
          const eski = aktif.yon;
          aktif.yon = govdeDon(c.engelIt, aktif.x, aktif.z, eski, eski + dolan.sec(fx, fz, e.nx, e.nz) * Math.min(1, d * 2) * 1.5 * dt, GOVDE, GOVDE_R);
          if (aktif.yon === eski) dolan.ters();
        }
      }

      const zeminY = yuzey(c, aktif.x, aktif.z);
      if (!havada && g.tusuAldi('Space')) { vy = 5.6; havada = true; hayvanSes.horlama(0); }
      if (havada) {
        vy -= 16.0 * dt;
        aktif.y += vy * dt;
        if (aktif.y <= zeminY) { aktif.y = zeminY; vy = 0; havada = false; hayvanSes.nalSesi('dortnala', 'toprak', 0); }
      } else {
        aktif.y += (zeminY - aktif.y) * Math.min(1, dt * 16);
      }

      // Dörtnalada nal tozu savur
      if (!havada && Math.abs(hiz) > 6.8) {
        toz.yay(aktif.x - fx * 0.8, aktif.y, aktif.z - fz * 0.8, -fx * 1.4, -fz * 1.4, 2);
      }

      const zeminTur = c.zemin.zeminTuru?.(aktif.x, aktif.z) ?? (aktif.y > 3050 ? 'kaya' : 'toprak');
      m.grup.position.set(aktif.x, aktif.y, aktif.z);
      m.grup.rotation.set(-aktif.egim * 0.75, aktif.yon, 0);
      m.animasyon(dt, {
        hiz,
        mesafe: 0,
        otlan: false,
        adimCb: (yuruyus) => {
          hayvanSes.nalSesi(yuruyus, zeminTur, 0);
          if (yuruyus === 'tiris' && Math.random() < 0.25) hayvanSes.eyerGicirtisi(0);
        },
      });

      // Binici karakteri yumuşak geçişle eyer üstüne oturur
      const kar = c.yaya?.karakter;
      if (kar) {
        const u = binisGecis * binisGecis * (3 - 2 * binisGecis);
        const yanOfs = (1 - u) * 0.85;
        const yOfs = (1 - u) * -0.45 + Math.sin(u * Math.PI) * 0.22;
        kar.grup.position.set(
          aktif.x + Math.cos(aktif.yon) * yanOfs,
          aktif.y + m.biniciY - 0.74 + yOfs,
          aktif.z - Math.sin(aktif.yon) * yanOfs,
        );
        kar.grup.rotation.set(-aktif.egim * 0.5, aktif.yon, 0);
        kar.animasyon(dt, { hiz, kosuyor: Math.abs(hiz) > 6.5, binici: true });
        donYum += (don - donYum) * Math.min(1, dt * 5);
        kar.grup.visible = !binici.poz(dt, m, { hiz, don: donYum, gecis: binisGecis });
      }

      // ---- Yarış kapı kontrolü ----
      if (yaris) {
        yaris.sure += dt;
        const p = parkur[yaris.kapi];
        if (Math.hypot(aktif.x - p.x, aktif.z - p.z) < 5.5) {
          yaris.kapi++;
          if (yaris.kapi >= parkur.length) {
            const prim = yaris.sure < 70 ? 100 : 0;
            const toplam = 350 + prim;
            odulVer(c, toplam, `At yarışı tamamlandı (${yaris.sure.toFixed(1)} sn)`);
            sevgiArtir(aktif, 15, c, `Parkur bitti (${yaris.sure.toFixed(1)} sn · +${toplam} ₺)`);
            yaris = null;
            parkurGrup.visible = false;
          } else {
            const sonraki = parkur[yaris.kapi];
            hedefHalka.position.set(sonraki.x, sonraki.y + 0.35, sonraki.z);
            hayvanSes.horlama(0);
          }
        }
        hudGuncelle();
      }

      // ---- Katır 2. Kamp ikmal kontrolü ----
      if (ikmal && aktif === ikmal.binek) {
        const d = Math.hypot(DAG_NOKTALAR.kamp2.x - aktif.x, DAG_NOKTALAR.kamp2.z - aktif.z);
        if (d < 16) {
          ikmal.binek.yuklu = false;
          ikmal.binek.model.yukAyarla(false);
          odulVer(c, 500, '2. Kamp dağ ikmali teslim edildi');
          sevgiArtir(aktif, 20, c, '2. Kamp malzemeleri ulaştırıldı (+500 ₺)');
          ikmal = null;
          ikmalHalka.visible = false;
        }
        hudGuncelle();
      }
    },

    kamera(c, dt) {
      if (!aktif) return;
      const { kamera } = c;
      // Fotoğraf noktası kısa manzara çerçevesi (Büyük ve Küçük Ağrı)
      if (fotoSure > 0) {
        kamera.position.lerp(new T.Vector3(AT_YERI.eliFoto.x - 1.5, zemin.y(AT_YERI.eliFoto.x, AT_YERI.eliFoto.z) + 3.2, AT_YERI.eliFoto.z + 2.5), Math.min(1, dt * 3.5));
        kamera.lookAt(DAG_NOKTALAR.zirve.x, zemin.y(DAG_NOKTALAR.zirve.x, DAG_NOKTALAR.zirve.z) - 200, DAG_NOKTALAR.zirve.z);
        return;
      }

      const K = KAMERALAR[kameraKipi];
      const hedefFov = Math.abs(hiz) > 7.5 ? 66 : 60;
      if (Math.abs(kamera.fov - hedefFov) > 0.05) {
        kamera.fov += (hedefFov - kamera.fov) * Math.min(1, dt * 4.5);
        kamera.updateProjectionMatrix();
      }
      const yatay = Math.cos(kamEgim) * K.geri;
      const hx = aktif.x - Math.sin(kamYon) * yatay;
      const hz = aktif.z - Math.cos(kamYon) * yatay;
      let hy = aktif.y + K.bakYuk + Math.sin(kamEgim) * K.geri + (K.yuk - K.bakYuk) * 0.35;
      hy = Math.max(hy, yuzey(c, hx, hz) + 0.9);
      if (!kamPos) kamPos = new T.Vector3(hx, hy, hz);
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new T.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 6.5)); // yumuşak sarsıntısız takip
      kamPos.y = Math.max(kamPos.y, yuzey(c, kamPos.x, kamPos.z) + 0.85);
      kamera.position.copy(kamPos);
      kamera.lookAt(aktif.x, aktif.y + K.bakYuk, aktif.z);
    },

    konum() {
      if (!aktif) return { x: 0, y: 0, z: 0, yon: 0, hiz: 0, vites: 'Binek', rpm: 0 };
      const yuruyus = Math.abs(hiz) > 7.4 ? 'Dörtnala' : Math.abs(hiz) > 3.2 ? 'Tırıs' : Math.abs(hiz) > 0.2 ? 'Yürüme' : aktif.ozelAd;
      return { x: aktif.x, y: aktif.y, z: aktif.z, yon: aktif.yon, hiz: Math.abs(hiz), vites: yuruyus, rpm: 0 };
    },
  };
}
