// Arazi kipi (4x4): AraziSurus (dört teker ayrı yaylı süspansiyon, zemine göre tutunma, çamurda patinaj ve batma, 4H/4L),
// kodla pikap modeli, çamur fışkırması ve toprak yolda toz bulutu, gövdede biriken (kuru zeminde yavaşça kuruyup azalan) çamur,
// kalın dizel motor + çakıl/çamur sesleri, süspansiyon tampon gümlemesi, beş kamera (Arka, Yakın, Geniş, Yüksek, Kabin).
// Tuşlar: WASD, Boşluk el freni, L 4L/4H (yavaşken), F in, C kamera, R çamurdan kurtar (son sağlam yere geri al).
// Dışa açık: konumla(x, z, yon) (ışınlanma ve park), engelCoz(surus) (kasaba arabasıyla çarpışma), farlariAl(spotlar).
import * as THREE from '../lib/three.module.js';
import { AraziSurus } from '../surus.js';
import { AYAR } from '../sahne.js';
import { araziTekerleri, gorunenYuzey } from '../teker-temas.js';
import { aracModeliOlustur } from '../araclar-modeller.js'; // keşif 4x4'ü (arac-kesif.js; garajdakiyle aynı model, Türk plakası, plakaAyarla)
import { surusKamerasiKur } from '../kabin.js';
import { aracKaynagiEkle } from '../arac-engel.js'; // inip yürürken yaya arazi aracının içinden geçmesin
import { araziSesKur } from '../arazi-ses.js'; // kayıtlı dizel, çakıl, çamur, kapı sesleri (CC0)
import { camurOrtuKur } from '../camur-ortu.js'; // çamurlu yerlerde fotoğraf dokulu ıslak çamur
import { yolOrtuKur } from '../av-yol.js';
import { camurSicramaKur } from '../camur-sicrama.js'; // tekerden fırlayan ıslak çamur topakları, su damlaları, çamur perdesi
import { camCamurKur } from '../cam-camur.js'; // ön cama çarpan çamur, silecek (V)
import { ezilenZeminKur } from '../ezilen-zemin.js'; // tekerin gömüldüğü ezilen kar/çamur katmanı (oluk, yanlarda kabarma)
import { ayakIziKur } from '../av-ayakizi.js'; // teker izleri (çamurda oluk, karda iz, toprakta hafif; çamurlu teker asfalta iz taşır)
import { karTozuKur } from '../kar-tozu.js'; // karda tekerlerin kaldırdığı yumuşak, ışık alan kar bulutu
import { yukDefteri } from '../kis-fizik.js'; // kış işlerinin yükü (erzak, çekilen araba): kütle/güç ayarı, fizik kodu değişmez

// Takip kameraları alçak ve yakın (araç ekranı doldurur, ufuk görünür): zeminden en az yerPay yükseklikte, hızlanınca geri
// çekilir (hizCek + yay gecikmesi: 70 km/sa'te ~3 m), araca enYakin'dan fazla yaklaşmaz, aradaki sırt aracı örtmez. Fare
// tekeri mesafeyi ayarlar (×0,55–2,2).
// Arka (varsayılan; kullanıcı isteği: örnek oyundaki yakınlık ve yükseklik): tam arkadan, yüksekçe; aracın arkası ve tavanı
// görünür, yol önde uzanır, araç ekranın ortasının biraz altında durur. C ile öbür kameralara geçilir.
const KAMERALAR = [
  { ad: 'Arka', geri: 7.8, yuk: 3.8, bakIleri: 4.0, bakYuk: 1.4, yerPay: 1.2, hizCek: 0.1, yay: 1.8, enYakin: 4.6, araziGor: true },
  { ad: 'Yakın', geri: 7.4, yuk: 2.35, bakIleri: 3.2, bakYuk: 1.25, yerPay: 0.75, hizCek: 0.1, yay: 1.8, enYakin: 4.3, araziGor: true },
  { ad: 'Geniş', geri: 12.5, yuk: 4.0, bakIleri: 5.0, bakYuk: 1.5, yerPay: 0.9, hizCek: 0.1, yay: 1.6, enYakin: 4.6, araziGor: true },
  { ad: 'Yüksek', geri: 46, yuk: 32, bakIleri: 8, bakYuk: 2.0 },
  { ad: 'Kabin', kabin: true },
];

const _doku = {};
function noktaDoku(yumusak) {
  if (typeof document === 'undefined') return null;
  const ad = yumusak ? 'y' : 's';
  if (_doku[ad]) return _doku[ad];
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 31);
  if (yumusak) { gr.addColorStop(0, 'rgba(255,255,255,0.8)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  else { gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.68, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); }
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return (_doku[ad] = t);
}

// parçacık katmanı (Points): çamur topakları (ağır, düşer) ya da toz (hafif, süzülür, yayılır)
function katmanKur(say, renk, boyut, yercekimi, toz) {
  const pos = new Float32Array(say * 3).fill(-9999), vel = new Float32Array(say * 3), omur = new Float32Array(say);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: renk, size: boyut, map: noktaDoku(toz), alphaTest: toz ? 0 : 0.5, transparent: true, opacity: toz ? 0.34 : 0.96, depthWrite: false });
  const pts = new THREE.Points(geo, m);
  pts.frustumCulled = false; pts.visible = false;
  let sira = 0, canli = 0;
  return {
    pts,
    yay(x, y, z, vx, vy, vz, n) {
      pts.visible = true;
      for (let k = 0; k < n; k++) {
        const i = sira; sira = (sira + 1) % say;
        pos[i * 3] = x + (Math.random() - 0.5) * 0.3; pos[i * 3 + 1] = y + Math.random() * 0.15; pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.3;
        const yay = toz ? 0.9 : 1.6;
        vel[i * 3] = vx + (Math.random() - 0.5) * yay; vel[i * 3 + 1] = vy * (0.6 + Math.random() * 0.7); vel[i * 3 + 2] = vz + (Math.random() - 0.5) * yay;
        omur[i] = toz ? 1.4 + Math.random() * 1.4 : 0.45 + Math.random() * 0.5;
      }
    },
    guncelle(dt, zeminY) {
      if (!pts.visible) return;
      canli = 0;
      for (let i = 0; i < say; i++) {
        if (omur[i] <= 0) continue;
        omur[i] -= dt;
        if (omur[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
        vel[i * 3 + 1] -= yercekimi * dt;
        if (toz) { vel[i * 3] *= Math.exp(-1.2 * dt); vel[i * 3 + 2] *= Math.exp(-1.2 * dt); }
        pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (!toz && (i & 3) === 0) { const y = zeminY(pos[i * 3], pos[i * 3 + 2]); if (pos[i * 3 + 1] < y) omur[i] = 0; } // yere çarpan topak kaybolur
        canli++;
      }
      geo.attributes.position.needsUpdate = true;
      if (!canli) pts.visible = false;
    },
  };
}

// başlangıç arabasının yakınında, binaya ve yaya alanına girmeyen, düzce bir park yeri (arabanın arkasında, yolun sağında)
export function araziParkYeri(zemin, dizin, bas) {
  const fx = Math.sin(bas.yon), fz = Math.cos(bas.yon), sagX = -fz, sagZ = fx;
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const bos = (x, z) => {
    for (const [u, w] of [[2.9, 1.1], [2.9, -1.1], [-2.9, 1.1], [-2.9, -1.1], [0, 1.2], [0, -1.2]]) {
      const px = x + fx * u + fz * w, pz = z + fz * u - fx * w;
      if (dizin.icinde(px, pz) || zemin.yayaMi?.(px, pz) || zemin.engelMi?.(px, pz)) return false;
    }
    return Math.abs(yuzey(x + fx * 2.6, z + fz * 2.6) - yuzey(x - fx * 2.6, z - fz * 2.6)) < 0.9;
  };
  for (const geri of [17, 21, 25, 13, 29]) for (const yan of [2.4, 0, 4.2, -2.4]) {
    const x = bas.x - fx * geri + sagX * yan, z = bas.z - fz * geri + sagZ * yan;
    if (bos(x, z)) return { x, z, yon: bas.yon };
  }
  return { x: bas.x - fx * 18 + sagX * 3, z: bas.z - fz * 18 + sagZ * 3, yon: bas.yon };
}

export function araziKipiKur(ctx, { park = null, bildir = null, renk = null, plaka = null } = {}) {
  const { sahne, zemin, d } = ctx;
  const mobil = !!AYAR.mobil;
  const bas = park ?? araziParkYeri(zemin, d.dizin, d.surus.bas);
  const s = new AraziSurus(zemin, d.dizin, bas);
  if (d.surusDizin) s.dizin = d.surusDizin(s); // ana yolun bariyeri (anayol.js)
  const model = aracModeliOlustur('kesif', { mobil, ...(renk ? { renk } : {}), ...(plaka ? { plaka } : {}) });
  s.oz.R = model.R ?? s.oz.R; // fizikte teker yarıçapı modelinkiyle aynı (yeni gövde 0,43; eski 0,40)
  const yuk = yukDefteri(s.oz); // erzak.js, kurtarma.js: yukAyarla(kaynak, kg)
  const fOzel = []; // F'yi geçici olarak üstlenen işler (teslim, yükleme): f(c) → { yazi, eylem } | null; ilk dolu olan geçer, yoksa F inmek
  sahne.add(model.grup);
  aracKaynagiEkle((cb) => { if (model.grup.visible) cb(model.grup); });
  const tozP = katmanKur(mobil ? 36 : 90, '#b9a585', mobil ? 2.1 : 1.7, -0.25, true);
  const karToz = karTozuKur(sahne, { mobil }); // karda tekerden yükselen kar tozu bulutu (hız ve patinajla artar)
  const aSes = araziSesKur(ctx.ses);
  camurOrtuKur(sahne, zemin, { mobil }).catch((h) => console.warn('çamur örtüsü kurulamadı', h));
  let yolOrtu = null; // köy toprak yolu örtüsü + kar yığınları (araç yığını ezer: seti.ezik)
  yolOrtuKur(sahne, zemin, { mobil, yolBul: (x, z, p) => ctx.koyler?.yolBul?.(x, z, p) ?? null }).then((y) => { yolOrtu = y; }).catch((h) => console.warn('yol dokusu kurulamadı', h)); // köy toprak yolları her yerde fotoğraf dokulu
  const tekerIz = ayakIziKur(sahne, zemin, { mobil, turler: ['teker'], ad: 'arazi_teker_izleri' });
  let ez = null; try { ez = ezilenZeminKur(ctx, { mobil, yolBul: (x, z, p) => ctx.koyler?.yolBul?.(x, z, p) ?? null }); } catch (h) { console.warn('ezilen zemin kurulamadı', h); }
  const sonIz = [null, null, null, null], camurYuk = [0, 0, 0, 0];
  const parcaciklar = new THREE.Group(); parcaciklar.name = 'arazi_parcacik';
  parcaciklar.add(tozP.pts);
  sahne.add(parcaciklar);

  let kameraKipi = 0, kamUzak = 1; // kamUzak: fare tekeriyle ayarlanan mesafe çarpanı
  let ledBar = false; // tavan LED barı (N)
  const SPOT = { sonum: 1.0, kisa: 60, uzun: 95, led: 110 }; // far gücü: ışık uzaklıkla yavaş söner (arac-isiklari.js)
  const _K = {};
  const kam = surusKamerasiKur(); // ortak sürüş kamerası (kabin.js): yaylı takip, sarsıntı, kabin baş hareketleri
  let sonTampon = 0; // bu karede süspansiyonun tampona vuruşu (0–1)
  let kir = 0, toz = 0, darbeBekle = 0, kurtarBekle = 0, guvenliSure = 0, karArac = 0, suBekle = 0, oncekiSu = false;
  let karTeker = 0, karSicrama = 0, kardaTeker = 0; // karda sürüş: dişe dolan ve alt gövdeye sıçrayan kar; kalın kara basan teker oranı
  const guvenli = []; // çamurda değilken her saniye kaydedilen konumlar (R ile kurtarma)
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const gorunen = gorunenYuzey(zemin); let durusBekle = 0;
  const sicrama = camurSicramaKur(sahne, { mobil, yerY: (x, z) => yuzey(x, z) + 0.12 }); // çamur örtüsünün hizasında yere düşer
  // İki sürüş kipi aynı anda etkin olmaz. Ortak izler ve kar, araç değişince de yerde kalır.
  ctx.yerEtkileri = { ez, tekerIz, sicrama, karToz, mobil, get seti() { return yolOrtu?.seti; } };
  let camCamur = null; try { camCamur = camCamurKur(model, { mobil }); } catch (h) { console.warn('ön cam çamuru kurulamadı', h); }
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _m = new THREE.Vector3(), _yp = new THREE.Vector3(), _ters = new THREE.Matrix4();
  // fırlayan parça aracın üst gövdesine/kabine girerse yok olur; ön camın üstüne düştüyse orada leke bırakır
  const govdeCarpar = (x, y, z, tur, boy) => {
    _yp.set(x, y, z).applyMatrix4(_ters);
    if (Math.abs(_yp.x) > 0.98 || _yp.y < 0.8 || _yp.y > 2.05 || Math.abs(_yp.z) > 2.4) return false;
    const c = camCamur?.camda(_yp); if (c) camCamur.sicrat(Math.min(1, boy * 9), tur === 1 || tur === 3, c.x, c.s);
    return true;
  };
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _kam = new THREE.Vector3();
  const birikim = { camur: [0, 0, 0, 0], dalga: [0, 0, 0, 0], toz: [0, 0, 0, 0], cam: 0 };
  const ytler = [model.R, model.R, model.R, model.R], aci = [0, 0, 0, 0];

  let simit = 0, simitHiz = 0, simitHedef = 0; // direksiyon simidi açısı (rad): teker açısı × 19, ±540° (bir buçuk tur), kısa ataletle
  function modelGuncelle(dt) {
    model.grup.position.set(s.x, s.y + araziTekerleri(s, model.R, gorunen, ytler), s.z); // tekerler görünen yüzeye değer (teker-temas.js)
    model.grup.rotation.set(-s.egim, s.yon, s.yatis);
    for (let i = 0; i < 4; i++) aci[i] = (s.tekerHizi * dt) / model.R;
    const tekerAci = Math.max(-0.68, Math.min(0.68, s.dir * 1.7)), sonSimit = Math.max(-9.42, Math.min(9.42, -tekerAci * 19)), hedefSimit = simitHedef += Math.max(-12.5 * dt, Math.min(12.5 * dt, sonSimit - simitHedef)); // elin çevirebileceği hız (kabin.js SIMIT_HIZ)
    // kritik sönümlü yay, kapalı çözüm: adım adım tümlemede düşük FPS'te merkezde karede bir yön değiştirip titriyordu
    { const sdt = Math.min(dt, 0.1), e = simit - hedefSimit, a = simitHiz + 16 * e, u = Math.exp(-16 * sdt);
      simit = hedefSimit + (e + a * sdt) * u; simitHiz = (simitHiz - 16 * a * sdt) * u; }
    model.tekerlerAyarla(ytler, aci, tekerAci, simit);
    // dijital gösterge (arac-kokpit.js): hız, devir, vites; kasaba arabalarında kabin.js icGuncelle yapar, 4x4'te hep 0 ve P kalıyordu
    model.ibreler?.hiz?.(Math.abs(s.hiz) * 3.6); model.ibreler?.devir?.(s.rpm ?? 800); model.ibreler?.vites?.(s.vites);
    model.grup.updateMatrixWorld();
  }

  function konumla(x, z, yon = 0) {
    sonIz.fill(null);
    for (let i = 0; i < 4; i++) ez?.birak(i);
    s.bas = { x, z, yon };
    s.sifirla();
    guvenli.length = 0;
    modelGuncelle(0);
    kam.sifirla();
  }
  konumla(bas.x, bas.z, bas.yon);

  // gece farları: oyuncu arabasının iki spot ışığı 4x4'e binince ona taşınır (ışık sayısı değişmez → gölgelendirici yeniden derlenmez)
  let farlar = null, farEski = null;
  const farlariTasi = (bize) => {
    if (!farlar?.length) return;
    if (bize) {
      farEski = farlar.map((f) => ({ ust: f.parent, p: f.position.clone(), hp: f.target.position.clone(), hUst: f.target.parent }));
      farlar.forEach((f, i) => { const sx = i ? -0.72 : 0.72; model.grup.add(f, f.target); f.position.set(sx, 0.99, 2.7); f.target.position.set(sx * 0.6, 0.1, 24); });
    } else if (farEski) {
      farlar.forEach((f, i) => { const e = farEski[i]; e.ust?.add(f); e.hUst?.add(f.target); f.position.copy(e.p); f.target.position.copy(e.hp); });
      farEski = null;
    }
  };

  const fOzelBul = (c) => { for (const f of fOzel) { const o = f(c); if (o) return o; } return null; };
  // etkileşimler: yayayken bin, 4x4'teyken (yavaşken) in
  ctx.etkilesim.ekle({
    id: 'arazi-bin', x: () => s.x, z: () => s.z, r: 4.6,
    yazi: (c) => (c.ekonomi && !c.ekonomi.isAcikMi('kis') ? `F · 4x4 (${(c.ekonomi.fiyat('kesif')).toLocaleString('tr-TR')} ₺)` : "F · 4x4'e bin"),
    kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: (c) => { if (c.ekonomi && !c.ekonomi.kilitBildir('kis')) return; aSes.baslat(); if (aSes.hazir) aSes.kapi(false); else c.ses.kapiSesi(false); c.kip.gec('arazi'); },
  });
  ctx.etkilesim.ekle({
    id: 'arazi-in', x: () => s.x, z: () => s.z, r: 6,
    yazi: (c) => fOzelBul(c)?.yazi ?? "F · 4x4'ten in",
    kosul: (c) => c.kip.aktifAd === 'arazi' && Math.abs(s.hiz) < 5.5,
    eylem: (c) => {
      const oz = fOzelBul(c); if (oz) { oz.eylem(c); return; }
      s.hiz = 0; s.yanalHiz = 0; s.kayma = 0;
      if (aSes.hazir) aSes.kapi(true); else c.ses.kapiSesi(true);
      const fx = Math.sin(s.yon), fz = Math.cos(s.yon), lx = fz, lz = -fx;
      let px = s.x + lx * 2.2 + fx * 0.3, pz = s.z + lz * 2.2 + fz * 0.3;
      if (c.d.dizin.icinde(px, pz)) { px = s.x - lx * 2.2; pz = s.z - lz * 2.2; }
      if (c.d.dizin.icinde(px, pz)) { px = s.x - fx * 3.6; pz = s.z - fz * 3.6; }
      c.kip.gec('yaya', { x: px, z: pz, yon: s.yon });
    },
  });

  // 4x4 ile kasaba arabası birbirinin içinden geçmesin (üçer daire: ön, orta, arka)
  function engelCoz(araba) {
    if (!araba) return;
    const surenBiz = ctx.kip.aktifAd === 'arazi';
    const A = surenBiz ? s : araba, B = surenBiz ? araba : s; // A hareket eden, B duran
    const daireler = (o, yarim, r) => { const fx = Math.sin(o.yon), fz = Math.cos(o.yon); return [-yarim, 0, yarim].map((u) => [o.x + fx * u, o.z + fz * u, r]); };
    const dA = daireler(A, A === s ? 1.7 : 1.25, A === s ? 1.05 : 0.95), dB = daireler(B, B === s ? 1.7 : 1.25, B === s ? 1.05 : 0.95);
    for (const [ax, az, ar] of dA) for (const [bx, bz, br] of dB) {
      const dx = ax - bx, dz = az - bz, L = Math.hypot(dx, dz), pen = ar + br - L;
      if (pen <= 0 || L < 1e-4) continue;
      const nx = dx / L, nz = dz / L;
      A.x += nx * pen; A.z += nz * pen;
      if (A === s) modelGuncelle(0);
      const fx = Math.sin(A.yon), fz = Math.cos(A.yon);
      if ((fx * nx + fz * nz) * A.hiz < 0) { if (Math.abs(A.hiz) > 4.8 && A === s) s.darbe = Math.max(s.darbe, Math.min(1, Math.abs(A.hiz) / 12)); A.hiz *= -0.25; }
      return;
    }
  }

  // teker izleri: her teker yere değdiği yerden 0,5 m'de bir şerit bırakır. Çamurda koyu oluk (patinajda geniş), karda belirgin,
  // toprak ve stabilizede hafif, çayırda ezik ot; asfaltta ve kayada iz yok, ama çamurdan yeni çıkan teker çamur taşır: bir süre
  // (mesafeyle azalarak) çamurlu iz bırakır
  const IZ_RENK_CAMUR = [0.17, 0.12, 0.08];
  const IZ_TUR = { kar: { renk: [0.56, 0.6, 0.68], guc: 0.72 }, camur: { renk: [0.13, 0.095, 0.065], guc: 0.92 }, cakil: { renk: [0.3, 0.25, 0.2], guc: 0.42 }, cim: { renk: [0.19, 0.23, 0.11], guc: 0.32 } };
  function izGuncelle(dt) {
    const kar = (zemin.hava?.kar ?? 0) > 0.3;
    for (let i = 0; i < 4; i++) {
      const t = s.tk[i];
      if (!t.temas) { sonIz[i] = null; continue; }
      model.tekerDunya(i, _v, ytler);
      if (t.camur > 0.25) camurYuk[i] = Math.min(1, camurYuk[i] + dt * 2 * t.camur);
      if (!sonIz[i]) { sonIz[i] = [_v.x, _v.z]; continue; }
      const dx = _v.x - sonIz[i][0], dz = _v.z - sonIz[i][1], d = Math.hypot(dx, dz);
      if (d < 0.5) continue;
      const mx = (_v.x + sonIz[i][0]) / 2, mz = (_v.z + sonIz[i][1]) / 2, yon = Math.atan2(dx, dz);
      sonIz[i] = [_v.x, _v.z];
      if (d > 4) continue; // ışınlanma ya da sıçrama
      const sert = t.tur === 'asfalt' || t.tur === 'kaya';
      const yolda = t.tur === 'toprak' || t.tur === 'stabilize'; // kışın köy yolunda kar erimiş: iz koyu sulu çamur (karda gri oluk değil)
      let zt = t.camur > 0.25 ? 'camur' : kar && yolda ? 'camur' : kar && !sert ? 'kar' : t.tur === 'cayir' ? 'cim' : yolda ? 'cakil' : null;
      let ek = zt ? IZ_TUR[zt] : null;
      if (kar && yolda && t.camur <= 0.25) ek = { guc: 0.5, renk: IZ_RENK_CAMUR, omur: 240 };
      if (!zt || (zt !== 'camur' && zt !== 'kar' && camurYuk[i] > 0.08)) { // çamur taşıyan teker
        if (camurYuk[i] > 0.08) { zt = 'camur'; ek = { guc: camurYuk[i] * 0.85, renk: IZ_RENK_CAMUR, omur: 300 }; }
      }
      if (t.camur <= 0.25) camurYuk[i] *= Math.exp(-d / 22); // çamur mesafeyle dökülür
      if (!zt) continue;
      const en = 0.36 * (zt === 'camur' ? 1 + s.patinaj * 0.4 : 1);
      tekerIz.birak('teker', mx, mz, yon, en, d + 0.06, zt, ek);
    }
    tekerIz.karYagiyor((zemin.hava?.kar ?? 0) > 0.05 && ctx?.hava?.durum?.().tur === 'kar' ? 1 : 0);
    tekerIz.guncelle(dt);
  }

  function parcacikGuncelle(dt) {
    const fx = Math.sin(s.yon), fz = Math.cos(s.yon), v = Math.abs(s.hiz), oran = mobil ? 0.45 : 1;
    for (let i = 0; i < 4; i++) {
      const t = s.tk[i];
      if (!t.temas) continue;
      const wheelV = Math.abs(s.tekerHizi);
      // çamur: dönen tekerin arka yüzünden teğet doğrultuda fırlayan topaklar (kayma hızıyla çok ve hızlı; patinajda
      // geniş perde), hızla giderken ön tekerlerin iki yana ittiği dalga; su birikintisinde damlalar ve sulu çamur
      if (t.camur > 0.08 && (wheelV > 0.6 || v > 1)) {
        const kay = Math.abs(s.tekerHizi - s.hiz), sulu = t.camur > 0.8, R = model.R;
        birikim.camur[i] = Math.min(16, birikim.camur[i] + dt * t.camur * (kay * 22 + wheelV * 3) * oran);
        if (i < 2 && v > 2.5) birikim.dalga[i] = Math.min(12, birikim.dalga[i] + dt * t.camur * (v - 2) * (sulu ? 11 : 6) * oran);
        if (birikim.camur[i] >= 1 || birikim.dalga[i] >= 1) {
          const e = model.grup.matrixWorld.elements;
          _r.set(e[0], e[1], e[2]).normalize(); _u.set(e[4], e[5], e[6]).normalize(); _f.set(e[8], e[9], e[10]).normalize();
          model.tekerDunya(i, _m, ytler); _m.addScaledVector(_u, R - 0.05); // teker merkezi
        }
        const yt = Math.sign(s.tekerHizi || s.hiz || 1), yanS = i % 2 === 0 ? 1 : -1;
        while (birikim.camur[i] >= 1) {
          birikim.camur[i]--;
          const tur = sulu && Math.random() < 0.55 ? (Math.random() < 0.5 ? 1 : 3) : kay > 3 && Math.random() < 0.15 ? 2 : 0;
          const el = 0.2 + Math.random() * 0.85, ce = Math.cos(el), se = Math.sin(el), yan = (Math.random() - 0.5) * 0.7;
          const hz = Math.min(14, 1.2 + kay * 0.6 + wheelV * 0.22) * (0.55 + Math.random() * 0.7) * (tur === 2 ? 0.6 : 1);
          _v.copy(_m).addScaledVector(_f, -yt * R * 0.8).addScaledVector(_u, R * (-0.35 + Math.random() * 0.6)).addScaledVector(_r, (Math.random() - 0.5) * 0.28);
          _v2.copy(_f).multiplyScalar(-yt * ce * hz + s.hiz).addScaledVector(_u, se * hz).addScaledVector(_r, yan * hz);
          sicrama.yay(_v.x, _v.y, _v.z, _v2.x, _v2.y, _v2.z, tur, tur === 2 ? 0.3 + Math.random() * 0.3 : tur === 1 ? 0.03 + Math.random() * 0.035 : 0.04 + Math.random() ** 2 * 0.12, tur === 2 ? 0.5 : 1.6);
        }
        while (birikim.dalga[i] >= 1) {
          birikim.dalga[i]--;
          const tur = sulu ? (Math.random() < 0.7 ? 1 : 3) : 0, hz = v * (0.25 + Math.random() * 0.3);
          _v.copy(_m).addScaledVector(_r, yanS * 0.22).addScaledVector(_f, R * 0.5).addScaledVector(_u, -R * 0.6);
          _v2.copy(_r).multiplyScalar(yanS * (0.8 + Math.random() * 0.9) * hz).addScaledVector(_u, (1 + Math.random() * 1.3) * hz).addScaledVector(_f, (0.2 + Math.random() * 0.5) * hz + s.hiz * 0.6);
          sicrama.yay(_v.x, _v.y, _v.z, _v2.x, _v2.y, _v2.z, tur, tur === 1 ? 0.025 + Math.random() * 0.035 : 0.03 + Math.random() ** 2 * 0.07, 1.4);
        }
      }
      // toz: kuru toprak, stabilize ve çayırda hızla giderken (arka tekerler)
      if (i >= 2 && (t.tur === 'toprak' || t.tur === 'stabilize' || t.tur === 'cayir' || t.tur === 'kaya') && t.camur < 0.1 && v > 3.5) {
        birikim.toz[i] += dt * (v - 3) * (t.tur === 'cayir' ? 0.25 : 0.7) * oran;
        if (birikim.toz[i] >= 1) {
          const n = Math.min(3, Math.floor(birikim.toz[i])); birikim.toz[i] -= n;
          model.tekerDunya(i, _v, ytler);
          tozP.yay(_v.x - fx * 0.6, _v.y + 0.2, _v.z - fz * 0.6, fx * s.hiz * 0.25, 0.7, fz * s.hiz * 0.25, n);
        }
      }
    }
    // kar tozu: karlı zeminde dört tekerden (arkadan çok) yükselen bulut. Hızla artar, patinajda ve yana kayarken fışkırır,
    // frende ön tekerler karı öne sürer. Parça aracın hızının bir kısmını taşır, geriye ve yukarı savrulur, sonra asılı kalır.
    if ((zemin.hava?.kar ?? 0) > 0.3) {
      birikim.kar ??= [0, 0, 0, 0];
      const kay = Math.abs(s.tekerHizi - s.hiz), yanal = Math.abs(s.yanalHiz), yt = Math.sign(s.tekerHizi || s.hiz || 1), rx = fz, rz = -fx;
      const frenK = s.stop && v > 3 ? 1 : 0;
      for (let i = 0; i < 4; i++) {
        const t = s.tk[i]; if (!t.temas || t.tur === 'asfalt' || t.tur === 'buz' || t.camur > 0.25) continue;
        const arka = i >= 2;
        birikim.kar[i] = Math.min(6, birikim.kar[i] + dt * oran * (Math.max(0, v - 2) * (arka ? 1.5 : 0.7) + s.patinaj * (arka ? 16 : 9) + yanal * 2.4 + frenK * (arka ? 2 : 7)));
        while (birikim.kar[i] >= 1) {
          birikim.kar[i]--;
          model.tekerDunya(i, _v, ytler);
          const geri = yt * (0.7 + kay * 0.45 + Math.random() * 1.4) - frenK * (arka ? 0 : 2.5), ileri = s.hiz * 0.24 - geri, yan = (Math.random() - 0.5) * 1.6 + (i % 2 === 0 ? 0.5 : -0.5) + Math.sign(s.yanalHiz) * yanal * 0.4;
          karToz.yay(
            _v.x - fx * yt * 0.35 + rx * (Math.random() - 0.5) * 0.3, _v.y + 0.12 + Math.random() * 0.2, _v.z - fz * yt * 0.35 + rz * (Math.random() - 0.5) * 0.3,
            fx * ileri + rx * yan, 0.8 + v * 0.05 + s.patinaj * 2.2 + Math.random() * 0.8, fz * ileri + rz * yan,
            0.42 + Math.random() * 0.5 + Math.min(0.5, v * 0.018), 1.0 + Math.random() * 1.1, 0.48 + 0.34 * Math.min(1, v / 14 + s.patinaj));
        }
      }
    }
    _ters.copy(model.grup.matrixWorld).invert();
    sicrama.guncelle(dt, govdeCarpar); tozP.guncelle(dt, yuzey);
    karToz.guncelle(dt, yuzey, ctx.kamera, ctx.renderer ?? ctx.o?.renderer, { gunes: ctx.o?.gunes, ortam: sahne.fog?.color, gece: ctx.o?.zaman?.gece ?? 0, sisYogunluk: sahne.fog?.density });
    // ön cam: önden fırlayan çamura araç hızla girer (hızla ve su birikintisinde çok), patinajda biraz
    if (camCamur) {
      const on = (s.tk[0].camur + s.tk[1].camur) / 2, kay = Math.abs(s.tekerHizi - s.hiz), sulu = on > 0.8;
      if (on > 0.08) birikim.cam = Math.min(8, birikim.cam + dt * on * (Math.max(0, v - 1.5) * 2.0 + kay * 0.3) * (sulu ? 1.6 : 1));
      while (birikim.cam >= 1) { birikim.cam--; camCamur.sicrat(Math.min(1, 0.25 + v / 14 + Math.random() * 0.3), sulu && Math.random() < 0.6); }
    }
  }

  function kirGuncelle(dt) {
    const v = Math.abs(s.hiz);
    const cam = (s.tk[0].camur + s.tk[1].camur + s.tk[2].camur + s.tk[3].camur) / 4;
    const kuruToprak = s.tk.filter((t) => t.camur < 0.1 && (t.tur === 'toprak' || t.tur === 'stabilize' || t.tur === 'kaya')).length / 4;
    if (cam > 0.05) kir = Math.min(1, kir + dt * cam * (0.012 + v * 0.01 + s.patinaj * 0.06));
    else kir = Math.max(0, kir - dt * (s.zeminTur === 'asfalt' ? 0.003 : 0.0012)); // kuruyunca yavaş yavaş dökülür
    if (kuruToprak > 0 && v > 2) toz = Math.min(0.85, toz + dt * kuruToprak * v * 0.0016);
    else toz = Math.max(0, toz - dt * (s.zeminTur === 'asfalt' ? 0.004 : 0.001));
    model.kirAyarla(kir, toz * (1 - kir * 0.6));
    // kar: yağarken üst yüzeylerde birikir (dururken daha çabuk), hızla giderken rüzgâr süpürür; yağış yoksa yavaşça erir
    const hd = ctx?.hava?.durum?.(), yagar = hd && hd.tur === 'kar' ? hd.yogunluk : 0;
    karArac = Math.min(1, Math.max(0, karArac + dt * (yagar * (v < 1 ? 0.02 : 0.008) - Math.max(0, v - 8) * 0.0015 - (yagar > 0.05 ? 0 : 0.0015))));
    model.karAyarla?.(karArac);
    // karda sürüş: kalın kara basan teker dişini kar doldurur, savrulan kar alt gövdeye yapışır; yolda/asfaltta dökülür, yavaşça erir
    if (kardaTeker > 0 && v > 0.5) {
      karTeker = Math.min(1, karTeker + dt * kardaTeker * (0.12 + v * 0.02));
      karSicrama = Math.min(1, karSicrama + dt * kardaTeker * v * 0.005);
    } else {
      karTeker = Math.max(0, karTeker - dt * (v > 2 ? (s.zeminTur === 'asfalt' ? 0.05 : 0.02) : 0.003));
      karSicrama = Math.max(0, karSicrama - dt * (s.zeminTur === 'asfalt' && v > 8 ? 0.004 : 0.0012));
    }
    model.karSurusAyarla?.(karTeker, karSicrama);
  }

  return {
    ad: 'arazi',
    surus: s,
    model,
    konumla,
    engelCoz,
    durus(dt) { if ((durusBekle -= dt) < 0) { durusBekle = 1.5; modelGuncelle(0); } }, // park hâlinde: köy karosu ve yapılar sonradan yüklenince tekerler yeniden yere değer
    farlariAl(liste) { farlar = liste; },
    yukAyarla: (kaynak, kg) => yuk.ayarla(kaynak, kg), // kış işleri: yük kaynağı → kg (toplam kütle; 0 kaldırır)
    get yuk() { return yuk.toplam(); },
    get tampon() { return ctx.kip.aktifAd === 'arazi' ? sonTampon : 0; }, // bu karenin tampon vuruşu (yük düşürme)
    fOzelEkle(f) { fOzel.push(f); }, // F'yi geçici olarak üstlenen iş (yük boşaltma gibi)
    vincSes: (sariyor, yuk) => aSes.vinc?.(sariyor, yuk), // kurtarma.js: vinç motoru
    halatSes: (g) => aSes.halat?.(g),
    get l4() { return s.l4; },
    get ledBar() { return ledBar; },
    get kir() { return kir; },
    get sesHazir() { return aSes.hazir; }, // kayıtlı dizel sesleri yüklendi mi (deneme)
    get sesSayac() { return aSes.sayac; }, // kar gıcırtısı tanesi, egzoz patlaması, fren şiddeti, ABS süresi (deneme)
    get ezilen() { return ez; }, // ezilen kar/çamur katmanı (deneme)
    kirAyarla(c, t = 0) { kir = c; toz = t; model.kirAyarla(kir, toz); },
    get kar() { return karArac; },
    get karSurus() { return [karTeker, karSicrama]; }, // deneme
    karAyarla(k) { karArac = k; model.karAyarla?.(k); },

    gir(c, veri) {
      if (veri && Number.isFinite(veri.x)) konumla(veri.x, veri.z, veri.yon ?? 0);
      kam.sifirla();
      c.hud.ipucuAyarla(
        '<kbd>W</kbd><kbd>S</kbd> gaz/fren · <kbd>A</kbd><kbd>D</kbd> yön · <kbd>Boşluk</kbd> el freni · <kbd>L</kbd> 4L / 4H · <kbd>J</kbd> far · <kbd>N</kbd> LED bar · <kbd>Q</kbd><kbd>E</kbd> sinyal<br>' +
        '<kbd>F</kbd> in · <kbd>C</kbd> kamera (kabin) · fare tekeri: kamera mesafesi · <kbd>R</kbd> çamurdan kurtar · <kbd>V</kbd> silecek · <kbd>M</kbd> ses',
      );
      farlariTasi(true);
    },

    cik(c) {
      c.ses.motorGuncelle(850, 0, false);
      c.ses.kaymaGuncelle(0);
      c.ses.araziGuncelle?.(0, { etkin: false });
      aSes.durdur();
      kam.birak(c, model);
      c.isiklar?.birak?.(model);
      if (ledBar) { ledBar = false; model.ledBarAyarla?.(false); }
      farlariTasi(false);
    },

    guncelle(c, dt) {
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.tusuAldi('KeyV')) camCamur?.silecek();
      if (g.tusuAldi('KeyN') && model.ledBarAyarla && (!c.ekonomi || c.ekonomi.kilitBildir('ledbar'))) { ledBar = !ledBar; model.ledBarAyarla(ledBar); bildir?.(ledBar ? 'LED bar açık' : 'LED bar kapalı'); }
      { const hd = ctx?.hava?.durum?.(); camCamur?.guncelle(dt, { yagmur: hd && hd.tur === 'yagmur' ? hd.yogunluk : 0 }); }
      if (g.tusuAldi('KeyL')) {
        if (Math.abs(s.hiz) < 8) { s.l4 = !s.l4; bildir?.(s.l4 ? '4L: düşük vites (güçlü, yavaş)' : '4H: yüksek vites'); }
        else bildir?.('4L için yavaşla (30 km/sa altı)');
      }
      kurtarBekle = Math.max(0, kurtarBekle - dt);
      if (g.tusuAldi('KeyR') && kurtarBekle === 0) {
        kurtarBekle = 1.5;
        const p = guvenli.length > 2 ? guvenli[guvenli.length - 3] : guvenli[0] ?? { x: s.x, z: s.z, yon: s.yon };
        konumla(p.x, p.z, p.yon);
        bildir?.('4x4 son sağlam yere çekildi');
      }

      s.guncelle(dt, g.basili);
      yolOrtu?.seti.ezik(s.x, s.z);
      if (s.sonDarbe > 0) kam.darbe(s.sonDarbe);
      if (s.darbe > 0.3) kam.darbe(s.darbe * 0.8);
      // çamura saplanmadan önceki sağlam konumlar
      guvenliSure += dt;
      if (guvenliSure > 1 && s.camurYog < 0.08 && s.temas > 0.7 && Math.abs(s.yatis) < 0.4) {
        guvenliSure = 0;
        const son = guvenli[guvenli.length - 1];
        if (!son || Math.hypot(son.x - s.x, son.z - s.z) > 4) { guvenli.push({ x: s.x, z: s.z, yon: s.yon }); if (guvenli.length > 12) guvenli.shift(); }
      }
      modelGuncelle(dt);
      if (ez) { // ezilen kar/çamur: pencere aracı izler, yere değen teker altını kazar
        ez.guncelle(s.x, s.z);
        kardaTeker = 0;
        for (let i = 0; i < 4; i++) {
          if (!s.tk[i].temas) { ez.birak(i); continue; }
          model.tekerDunya(i, _v, ytler); ez.bas(i, _v.x, _v.z, _v.y - 0.05);
          if (s.tk[i].camur < 0.25 && ez.katman(_v.x, _v.z).D > 0.08) kardaTeker += 0.25;
        }
      }
      parcacikGuncelle(dt);
      izGuncelle(dt);
      kirGuncelle(dt);
      const gece = c.o?.zaman?.gece ?? 0;
      if (c.isiklar) c.isiklar.surus(dt, { s, model, grup: model.grup, tur: 'arazi', farNoktalari: model.farNoktalari ?? [[0.66, 1.0, 2.42], [-0.66, 1.0, 2.42]], stopNoktalari: model.stopNoktalari, ledBar, spot: SPOT });
      else model.farlar(gece > 0.2, gece);
      if (s.vitesOlay) { // vites büyütürken yüksek devirde bazen egzoz patlar
        c.ses.vitesSesi?.(s.vitesOlay, s.oz.agirlik ?? 2100);
        if (s.vitesOlay > 0 && s.rpm > 3200 && s.gazOrani > 0.7 && Math.random() < 0.45) aSes.patla?.(0.35, 1);
        s.vitesOlay = 0;
      }
      c.ses.elFreniGuncelle?.(!!g.basili.elFreni && Math.abs(s.hiz) < 40);

      // ses: kalın motor + 4x4 katmanı (çakıl, çamur, patinaj), tampon gümlemesi
      const toprakOran = s.zeminTur === 'asfalt' ? 0 : s.zeminTur === 'buz' ? 0.08 : s.zeminTur === 'cayir' ? 0.45 : 1, sesD = { rpm: s.rpm, gaz: s.gazOrani, etkin: true, camur: s.camurYog, patinaj: s.patinaj, hiz: s.hiz, toprak: toprakOran,
        kar: (zemin.hava?.kar ?? 0) > 0.3 ? Math.max(kardaTeker, s.zeminTur === 'asfalt' || s.zeminTur === 'buz' ? 0 : 0.5) * s.temas : 0, fren: s.stop && s.hiz > 0.5 ? 1 : 0, abs: !!s.abs };
      aSes.guncelle(dt, sesD);
      c.ses.motorGuncelle(s.rpm * 0.8, s.gazOrani, !aSes.hazir); // kayıtlı dizel varsa kodla üretilen motor susar
      c.ses.kaymaGuncelle(s.kayma);
      c.ses.araziGuncelle?.(dt, { ...sesD, etkin: !aSes.hazir });
      // su birikintisine girerken (ve içinde hızla giderken) su sıçrama sesi
      suBekle = Math.max(0, suBekle - dt);
      const suda = s.camurYog > 0.7, sv = Math.abs(s.hiz);
      if (aSes.hazir && suda && sv > 2.5 && suBekle === 0 && (!oncekiSu || sv > 4)) { aSes.su(Math.min(1, 0.35 + sv * 0.05)); suBekle = oncekiSu ? 1.1 : 0.8; }
      oncekiSu = suda;
      darbeBekle = Math.max(0, darbeBekle - dt);
      if (s.darbe > 0.05 && darbeBekle === 0) { c.ses.suspansiyonDarbe?.(s.darbe); darbeBekle = 0.22; }
      sonTampon = s.darbe; // erzak.js yük düşürme ölçüsü okur (kis-fizik.js sarsintiOlcer)
      s.darbe = 0;
    },

    kamera(c, dt) {
      const K = KAMERALAR[kameraKipi];
      if (K.kabin) { kam.kabin(c, dt, { s, model, grup: model.grup, tur: 'arazi' }); return; } // sürücü gözünden: gövdeyle sallanır
      if (kam.kabinde) kam.birak(c, model);
      model.icGorunum(false);
      // fare tekeri: mesafe (yaklaş / uzaklaş); yükseklik mesafeyle birlikte ölçeklenir, bakış noktası araçta kalır
      const tk = c.girdi.fare?.tekerlek ?? 0;
      if (tk) kamUzak = Math.max(0.55, Math.min(2.2, kamUzak * (tk > 0 ? 1.12 : 1 / 1.12)));
      Object.assign(_K, K); _K.geri = K.geri * kamUzak; _K.yuk = K.yuk * (0.45 + 0.55 * kamUzak);
      kam.takip(c, dt, { s, K: _K, dizin: d.dizin, yuzey });
    },

    konum() {
      return { x: s.x, y: s.y, z: s.z, yon: s.yon, hiz: Math.abs(s.hiz), vites: `${s.l4 ? '4L' : '4H'} ${s.vites}`, rpm: s.rpm };
    },
  };
}
