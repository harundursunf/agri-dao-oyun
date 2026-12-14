// Arazi kipi (4x4): AraziSurus (dört teker ayrı yaylı süspansiyon, zemine göre tutunma, çamurda patinaj ve batma, 4H/4L),
// kodla pikap modeli, çamur fışkırması ve toprak yolda toz bulutu, gövdede biriken (kuru zeminde yavaşça kuruyup azalan) çamur,
// kalın dizel motor + çakıl/çamur sesleri, süspansiyon tampon gümlemesi, dört kamera (Yakın, Geniş, Yüksek, Kabin).
// Tuşlar: WASD, Boşluk el freni, L 4L/4H (yavaşken), F in, C kamera, R çamurdan kurtar (son sağlam yere geri al).
// Dışa açık: konumla(x, z, yon) (ışınlanma ve park), engelCoz(surus) (kasaba arabasıyla çarpışma), farlariAl(spotlar).
import * as THREE from '../lib/three.module.js';
import { AraziSurus } from '../surus.js';
import { AYAR } from '../sahne.js';
import { araziAraciOlustur } from '../arazi-araci.js';

const KAMERALAR = [
  { ad: 'Yakın', geri: 9.4, yuk: 3.5, bakIleri: 4.5, bakYuk: 1.6 },
  { ad: 'Geniş', geri: 17, yuk: 6.8, bakIleri: 6.5, bakYuk: 2.0 },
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

export function araziKipiKur(ctx, { park = null, bildir = null } = {}) {
  const { sahne, zemin, d } = ctx;
  const mobil = !!AYAR.mobil;
  const bas = park ?? araziParkYeri(zemin, d.dizin, d.surus.bas);
  const s = new AraziSurus(zemin, d.dizin, bas);
  const model = araziAraciOlustur({ mobil });
  sahne.add(model.grup);
  const camurP = katmanKur(mobil ? 70 : 170, '#3b2a1b', mobil ? 0.15 : 0.12, 9.8, false);
  const tozP = katmanKur(mobil ? 36 : 90, '#b9a585', mobil ? 2.1 : 1.7, -0.25, true);
  const parcaciklar = new THREE.Group(); parcaciklar.name = 'arazi_parcacik';
  parcaciklar.add(camurP.pts, tozP.pts);
  sahne.add(parcaciklar);

  let kameraKipi = 0, ilkKare = true, fareAci = 0, fareEgim = 0, fareBekleme = 0, simdiFov = 60, eskiNear = null;
  let kir = 0, toz = 0, darbeBekle = 0, kurtarBekle = 0, guvenliSure = 0;
  const guvenli = []; // çamurda değilken her saniye kaydedilen konumlar (R ile kurtarma)
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _kam = new THREE.Vector3();
  const birikim = { camur: [0, 0, 0, 0], toz: [0, 0, 0, 0] };
  const ytler = [model.R, model.R, model.R, model.R], aci = [0, 0, 0, 0];

  function modelGuncelle(dt) {
    model.grup.position.set(s.x, s.y, s.z);
    model.grup.rotation.set(-s.egim, s.yon, s.yatis);
    for (let i = 0; i < 4; i++) { ytler[i] = s.tk[i].yt; aci[i] = (s.tekerHizi * dt) / model.R; }
    model.tekerlerAyarla(ytler, aci, s.dir, -s.dir * 8.5);
    model.grup.updateMatrixWorld();
  }

  function konumla(x, z, yon = 0) {
    s.bas = { x, z, yon };
    s.sifirla();
    guvenli.length = 0;
    modelGuncelle(0);
    ilkKare = true;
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

  // etkileşimler: yayayken bin, 4x4'teyken (yavaşken) in
  ctx.etkilesim.ekle({
    id: 'arazi-bin', x: () => s.x, z: () => s.z, r: 4.6, yazi: "F · 4x4'e bin",
    kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: (c) => { c.ses.kapiSesi(false); c.kip.gec('arazi'); },
  });
  ctx.etkilesim.ekle({
    id: 'arazi-in', x: () => s.x, z: () => s.z, r: 6, yazi: "F · 4x4'ten in",
    kosul: (c) => c.kip.aktifAd === 'arazi' && Math.abs(s.hiz) < 5.5,
    eylem: (c) => {
      s.hiz = 0; s.yanalHiz = 0; s.kayma = 0;
      c.ses.kapiSesi(true);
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

  function parcacikGuncelle(dt) {
    const fx = Math.sin(s.yon), fz = Math.cos(s.yon), v = Math.abs(s.hiz), oran = mobil ? 0.45 : 1;
    for (let i = 0; i < 4; i++) {
      const t = s.tk[i];
      if (!t.temas) continue;
      const wheelV = Math.abs(s.tekerHizi);
      // çamur topakları: tekerin arkasına ve yukarı (patinajda çok)
      if (t.camur > 0.08 && wheelV > 0.6) {
        birikim.camur[i] += dt * t.camur * (v * 1.3 + s.patinaj * 16 + 1) * oran * 1.6;
        if (birikim.camur[i] >= 1) {
          const n = Math.min(8, Math.floor(birikim.camur[i])); birikim.camur[i] -= n;
          model.tekerDunya(i, _v, ytler);
          const geri = Math.sign(s.tekerHizi || 1) * (1.2 + wheelV * 0.35);
          camurP.yay(_v.x - fx * 0.45 * Math.sign(s.tekerHizi || 1), _v.y + 0.1, _v.z - fz * 0.45 * Math.sign(s.tekerHizi || 1), -fx * geri + fx * s.hiz * 0.5, 2.2 + s.patinaj * 2.8, -fz * geri + fz * s.hiz * 0.5, n);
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
    camurP.guncelle(dt, yuzey); tozP.guncelle(dt, yuzey);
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
  }

  return {
    ad: 'arazi',
    surus: s,
    model,
    konumla,
    engelCoz,
    farlariAl(liste) { farlar = liste; },
    get l4() { return s.l4; },
    get kir() { return kir; },
    kirAyarla(c, t = 0) { kir = c; toz = t; model.kirAyarla(kir, toz); },

    gir(c, veri) {
      if (veri && Number.isFinite(veri.x)) konumla(veri.x, veri.z, veri.yon ?? 0);
      ilkKare = true; fareAci = 0; fareEgim = 0; fareBekleme = 0;
      c.hud.ipucuAyarla(
        '<kbd>W</kbd><kbd>S</kbd> gaz/fren · <kbd>A</kbd><kbd>D</kbd> yön · <kbd>Boşluk</kbd> el freni · <kbd>L</kbd> 4L / 4H<br>' +
        '<kbd>F</kbd> in · <kbd>C</kbd> kamera (kabin) · <kbd>R</kbd> çamurdan kurtar · <kbd>M</kbd> ses',
      );
      farlariTasi(true);
    },

    cik(c) {
      c.ses.motorGuncelle(850, 0, false);
      c.ses.kaymaGuncelle(0);
      c.ses.araziGuncelle?.(0, { etkin: false });
      if (eskiNear !== null) { c.kamera.near = eskiNear; c.kamera.updateProjectionMatrix(); eskiNear = null; }
      c.kamera.up.set(0, 1, 0);
      model.icGorunum(false);
      farlariTasi(false);
    },

    guncelle(c, dt) {
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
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
      // çamura saplanmadan önceki sağlam konumlar
      guvenliSure += dt;
      if (guvenliSure > 1 && s.camurYog < 0.08 && s.temas > 0.7 && Math.abs(s.yatis) < 0.4) {
        guvenliSure = 0;
        const son = guvenli[guvenli.length - 1];
        if (!son || Math.hypot(son.x - s.x, son.z - s.z) > 4) { guvenli.push({ x: s.x, z: s.z, yon: s.yon }); if (guvenli.length > 12) guvenli.shift(); }
      }
      modelGuncelle(dt);
      parcacikGuncelle(dt);
      kirGuncelle(dt);
      const gece = c.o?.zaman?.gece ?? 0;
      model.farlar(gece > 0.2, gece);

      // ses: kalın motor + 4x4 katmanı (çakıl, çamur, patinaj), tampon gümlemesi
      c.ses.motorGuncelle(s.rpm * 0.8, s.gazOrani, true);
      c.ses.kaymaGuncelle(s.kayma);
      const toprakOran = s.zeminTur === 'asfalt' ? 0 : s.zeminTur === 'cayir' ? 0.45 : 1;
      c.ses.araziGuncelle?.(dt, { rpm: s.rpm, gaz: s.gazOrani, etkin: true, camur: s.camurYog, patinaj: s.patinaj, hiz: s.hiz, toprak: toprakOran });
      darbeBekle = Math.max(0, darbeBekle - dt);
      if (s.darbe > 0.05 && darbeBekle === 0) { c.ses.suspansiyonDarbe?.(s.darbe); darbeBekle = 0.22; }
      s.darbe = 0;
    },

    kamera(c, dt) {
      const { kamera, girdi } = c;
      const K = KAMERALAR[kameraKipi];
      if (girdi.fare.surukle) {
        fareAci -= girdi.fare.dx * 0.006;
        fareEgim = Math.max(-0.35, Math.min(0.65, fareEgim + girdi.fare.dy * 0.0045 * (K.kabin ? -1 : 1)));
        fareBekleme = 1.4;
      } else if (fareBekleme > 0) fareBekleme = Math.max(0, fareBekleme - dt);
      else { const donus = Math.abs(s.hiz) > 1.5 ? 3.5 : 1.4; fareAci *= Math.exp(-donus * dt); fareEgim *= Math.exp(-donus * dt); }

      const hizOran = Math.min(1, Math.abs(s.hiz) / 28);
      const hedefFov = K.kabin ? 70 : 60 + 12 * hizOran;
      simdiFov += (hedefFov - simdiFov) * Math.min(1, dt * 5);
      if (Math.abs(kamera.fov - simdiFov) > 0.02) { kamera.fov = simdiFov; kamera.updateProjectionMatrix(); }

      if (K.kabin) { // sürücü gözünden: gövdeyle birlikte sallanır (süspansiyon hissi)
        if (eskiNear === null) { eskiNear = kamera.near; kamera.near = 0.12; kamera.updateProjectionMatrix(); }
        model.icGorunum(true);
        model.kabinGoz(_kam);
        kamera.position.copy(_kam);
        kamera.up.set(0, 1, 0).applyQuaternion(model.grup.quaternion); // gövdeyle birlikte yatar
        kamera.lookAt(model.kabinBak(_v2, fareAci, fareEgim * 0.6 - 0.02));
        ilkKare = true;
        return;
      }
      if (eskiNear !== null) { kamera.near = eskiNear; kamera.updateProjectionMatrix(); eskiNear = null; }
      model.icGorunum(false);
      kamera.up.set(0, 1, 0);

      const yon = s.yon + fareAci, fx = Math.sin(yon), fz = Math.cos(yon);
      const geri = K.geri * (1 + hizOran * 0.08), yuk = K.yuk + fareEgim * geri * 0.65;
      let hx = s.x - fx * geri, hz = s.z - fz * geri, hy = s.y + yuk;
      if (kameraKipi < 2) {
        const tKes = d.dizin.kesisim?.(s.x, s.z, hx, hz);
        if (tKes !== null && tKes !== undefined) {
          const oran = Math.max(0.28, tKes * 0.86);
          hx = s.x + (hx - s.x) * oran; hz = s.z + (hz - s.z) * oran; hy = s.y + Math.max(2.0, yuk * (0.65 + 0.35 * oran));
        }
      }
      hy = Math.max(hy, yuzey(hx, hz) + 1.5);
      if (ilkKare) { _kam.set(hx, hy, hz); ilkKare = false; }
      else _kam.lerp(_v.set(hx, hy, hz), 1 - Math.exp(-dt * (girdi.fare.surukle ? 14 : 6.2)));
      _kam.y = Math.max(_kam.y, yuzey(_kam.x, _kam.z) + 1.4);
      const ax = Math.sin(s.yon), az = Math.cos(s.yon), virajBak = s.dir * Math.min(1, Math.abs(s.hiz) / 10) * 3.0;
      kamera.position.copy(_kam);
      kamera.lookAt(s.x + ax * K.bakIleri + az * virajBak, s.y + K.bakYuk, s.z + az * K.bakIleri - ax * virajBak);
    },

    konum() {
      return { x: s.x, y: s.y, z: s.z, yon: s.yon, hiz: Math.abs(s.hiz), vites: `${s.l4 ? '4L' : '4H'} ${s.vites}`, rpm: s.rpm };
    },
  };
}
