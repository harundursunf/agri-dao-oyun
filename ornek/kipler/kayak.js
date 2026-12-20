// Kayak kipi: Ağrı Dağı'nda 3.900 m üstü karlı yamaçta "F · Kayak tak" ile başlar.
// Eğime göre yerçekimi + kenar tutunması + A/D dönüş + S kar sapanı freni + Space sıçrama +
// arkadan kar tozu parçacıkları (Points) + kayakçı duruşu. Kar dışına çıkınca durur.
import * as THREE from '../lib/three.module.js';
import { AYAR } from '../sahne.js';
import { KAR_SINIR_Y } from '../dag.js';

const KAMERALAR = [
  { geri: 6.0, yuk: 2.5, bakYuk: 1.35 },
  { geri: 10.5, yuk: 4.2, bakYuk: 1.45 },
];

function mat(renk) {
  return AYAR.malzeme?.('araba', { color: renk }, THREE) ?? new THREE.MeshLambertMaterial({ color: renk });
}

// Kayak takımı + batonlar (hafif köşe renkli MeshLambertMaterial + birleştirilmiş parçalar → mobilde 0 gölgelendirici takılması!)
export function kayakTakimiOlustur() {
  const grup = new THREE.Group();
  grup.name = 'kayak_takimi';

  const M = new THREE.MeshLambertMaterial({ vertexColors: true });
  const birlestir = (parcalar) => {
    const P = [], N = [], C = [];
    for (const [geo, hex, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0] of parcalar) {
      const g = geo.index ? geo.toNonIndexed() : geo;
      g.applyMatrix4(new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(1, 1, 1),
      ));
      if (!g.attributes.normal) g.computeVertexNormals();
      const pos = g.attributes.position, nor = g.attributes.normal, col = new THREE.Color(hex);
      for (let i = 0; i < pos.count; i++) {
        P.push(pos.getX(i), pos.getY(i), pos.getZ(i));
        N.push(nor.getX(i), nor.getY(i), nor.getZ(i));
        C.push(col.r, col.g, col.b);
      }
      if (g !== geo) g.dispose();
      geo.dispose();
    }
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    bg.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    bg.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    bg.computeBoundingSphere();
    return bg;
  };

  const kayaklar = [];
  for (const x of [-0.16, 0.16]) {
    const k = new THREE.Mesh(birlestir([
      [new THREE.BoxGeometry(0.11, 0.03, 1.72), '#c83226', 0, 0, 0],
      [new THREE.BoxGeometry(0.105, 0.028, 0.26), '#c83226', 0, 0.05, 0.94, -0.45],
      [new THREE.BoxGeometry(0.11, 0.06, 0.28), '#1d2025', 0, 0.04, -0.02],
    ]), M);
    k.position.set(x, 0.03, 0);
    k.castShadow = true;
    grup.add(k);
    kayaklar.push(k);
  }

  // İki kayak batonu tek Mesh'te
  const batonParca = [];
  for (const x of [-0.32, 0.32]) {
    const rz = x > 0 ? -0.10 : 0.10;
    batonParca.push(
      [new THREE.CylinderGeometry(0.013, 0.011, 1.22, 5), '#d6dbe0', x, 0.54, -0.19, 0.58, 0, rz],
      [new THREE.CylinderGeometry(0.055, 0.055, 0.015, 7), '#2a2e35', x + (x > 0 ? 0.06 : -0.06), 0.12, -0.46, 0.58, 0, rz],
    );
  }
  grup.add(new THREE.Mesh(birlestir(batonParca), M));

  return { grup, kayaklar };
}

// Arkadan savrulan kar tozu parçacıkları (Points, hafif sabit havuz; başlangıçta ön-ısınmalı → ilk kayakta 2 sn donma olmaz!)
export function karTozuOlustur(adet = 110) {
  const pos = new Float32Array(adet * 3);
  const vel = new Float32Array(adet * 3);
  const omur = new Float32Array(adet);
  for (let i = 0; i < adet; i++) pos[i * 3 + 1] = -9999;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  let tozTex = null;
  if (typeof document !== 'undefined') {
    const cv = document.createElement('canvas'); cv.width = cv.height = 32;
    const cx = cv.getContext('2d');
    const gr = cx.createRadialGradient(16, 16, 2, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)');
    gr.addColorStop(0.55, 'rgba(225,238,250,0.55)');
    gr.addColorStop(1, 'rgba(225,238,250,0)');
    cx.fillStyle = gr; cx.fillRect(0, 0, 32, 32);
    tozTex = new THREE.CanvasTexture(cv);
  }
  const m = new THREE.PointsMaterial({ color: '#e6f2fc', map: tozTex, size: 0.72, transparent: true, opacity: 0.82, depthWrite: false });
  const points = new THREE.Points(geo, m);
  points.frustumCulled = false;
  points.visible = true; // ilk compileAsync / sahne karesinde gölgelendirici önceden derlensin (noktalar -9999'da görünmez)
  let sira = 0;
  let aktifMi = false;

  return {
    points,
    sifirla() {
      omur.fill(0);
      for (let i = 0; i < adet; i++) pos[i * 3 + 1] = -9999;
      geo.attributes.position.needsUpdate = true;
      aktifMi = false;
    },
    yay(x, y, z, vx, vy, vz, say = 3) {
      aktifMi = true;
      for (let k = 0; k < say; k++) {
        const i = sira;
        sira = (sira + 1) % adet;
        pos[i * 3] = x + (Math.random() - 0.5) * 0.45;
        pos[i * 3 + 1] = y + 0.08 + Math.random() * 0.18;
        pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.45;
        vel[i * 3] = vx + (Math.random() - 0.5) * 2.2;
        vel[i * 3 + 1] = vy + 0.9 + Math.random() * 1.4;
        vel[i * 3 + 2] = vz + (Math.random() - 0.5) * 2.2;
        omur[i] = 0.45 + Math.random() * 0.45;
      }
    },
    guncelle(dt) {
      if (!aktifMi) return;
      let canli = 0;
      for (let i = 0; i < adet; i++) {
        if (omur[i] <= 0) { pos[i * 3 + 1] = -9999; continue; }
        omur[i] -= dt;
        vel[i * 3 + 1] -= 3.8 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        canli++;
      }
      geo.attributes.position.needsUpdate = true;
      if (canli === 0) aktifMi = false;
    },
  };
}

export function kayakKipiKur(ctx) {
  const { sahne, etkilesim } = ctx;
  const takim = kayakTakimiOlustur();
  takim.grup.visible = false;
  sahne.add(takim.grup);

  const toz = karTozuOlustur(140);
  sahne.add(toz.points);

  // 3.900 m üstü karlı yamaçta "F · Kayak tak"
  etkilesim.ekle({
    id: 'kayak-tak',
    x: (c) => c.kip.konum().x,
    z: (c) => c.kip.konum().z,
    r: 10,
    yazi: (c) => (c.ekonomi && !c.ekonomi.isAcikMi('kayak') ? `F · Kayak takımı (${c.ekonomi.fiyat('kayak').toLocaleString('tr-TR')} ₺)` : 'F · Kayak tak'),
    kosul: (c) => c.kip.aktifAd === 'yaya' && c.kip.konum().y >= KAR_SINIR_Y && c.zemin.izgara(c.kip.konum().x, c.kip.konum().z).ad === 'dag',
    eylem: (c) => {
      if (c.ekonomi && !c.ekonomi.kilitBildir('kayak')) return; // kayak takımı satın alınmadan takılmaz
      const k = c.kip.konum();
      c.kip.gec('kayak', { x: k.x, z: k.z, yon: k.yon });
    },
  });

  // Kayak kipindeyken "F · Kayağı çıkar"
  etkilesim.ekle({
    id: 'kayak-cikar',
    x: (c) => c.kip.konum().x,
    z: (c) => c.kip.konum().z,
    r: 10,
    yazi: 'F · Kayağı çıkar',
    kosul: (c) => c.kip.aktifAd === 'kayak',
    eylem: (c) => c.kip.gec('yaya', { x, z, yon }),
  });

  let x = 0, y = 0, z = 0, yon = 0, vx = 0, vz = 0, vy = 0, havada = false;
  let yatis = 0, kamYon = 0, kamEgim = 0.24, kameraKipi = 0, ilkKare = true, kamPos = null;
  const yuzey = (c, px, pz) => (c.zemin.yuzeyY ? c.zemin.yuzeyY(px, pz) : c.zemin.y(px, pz));

  return {
    ad: 'kayak',
    takim,
    toz,

    gir(c, veri) {
      x = veri?.x ?? 14223;
      z = veri?.z ?? -19210;
      y = yuzey(c, x, z);
      // Yokuş aşağı yönü bul (ilk hız başlangıcı doğal olsun)
      const gx = (c.zemin.y(x + 4, z) - c.zemin.y(x - 4, z)) / 8;
      const gz = (c.zemin.y(x, z + 4) - c.zemin.y(x, z - 4)) / 8;
      yon = Math.hypot(gx, gz) > 0.05 ? Math.atan2(-gx, -gz) : (veri?.yon ?? 0);
      vx = Math.sin(yon) * 1.8;
      vz = Math.cos(yon) * 1.8;
      vy = 0; havada = false; yatis = 0;
      kamYon = yon; kamEgim = 0.24; ilkKare = true;
      takim.grup.visible = true;
      toz.sifirla();

      const kar = c.yaya?.karakter;
      if (kar) kar.grup.visible = true;

      c.hud.ipucuAyarla(
        '<kbd>A</kbd><kbd>D</kbd> dönüş · <kbd>W</kbd> hızlan · <kbd>S</kbd> kar sapanı fren · <kbd>Boşluk</kbd> sıçra<br>' +
        '<kbd>Fare</kbd> kamera · <kbd>C</kbd> açı · <kbd>F</kbd> kayağı çıkar · <kbd>H</kbd> harita',
      );
    },

    cik(c) {
      takim.grup.visible = false;
      toz.sifirla();
      c.ses.kaymaGuncelle(0);
      const kar = c.yaya?.karakter;
      if (kar) { kar.grup.visible = false; kar.grup.rotation.set(0, yon, 0); }
    },

    guncelle(c, dt) {
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.fare.surukle) {
        kamYon -= g.fare.dx * 0.006;
        kamEgim = Math.max(-0.15, Math.min(0.95, kamEgim + g.fare.dy * 0.005));
      }

      const don = (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0);
      const fren = !!g.basili.fren; // S = kar sapanı freni
      const egil = !!g.basili.gaz;  // W = öne eğil / hızlan

      // Dönüş ve kayakçı yana yatışı
      const hiz = Math.hypot(vx, vz);
      const donHiz = 1.65 + Math.min(0.75, hiz * 0.035);
      yon += don * donHiz * dt;
      yatis += (don * Math.min(0.38, 0.14 + hiz * 0.012) - yatis) * Math.min(1, dt * 8);

      // Kar sapanı açısı (S basılıyken kayak burunları içeri kapanır)
      const sapanAci = fren ? 0.26 : 0;
      takim.kayaklar[0].rotation.y += (-sapanAci - takim.kayaklar[0].rotation.y) * Math.min(1, dt * 10);
      takim.kayaklar[1].rotation.y += (sapanAci - takim.kayaklar[1].rotation.y) * Math.min(1, dt * 10);

      const fx = Math.sin(yon), fz = Math.cos(yon);
      const rx = fz, rz = -fx;

      // Arazi eğimi (kar üstünde yerçekimi yokuş aşağı iter)
      const gx = (c.zemin.y(x + 4, z) - c.zemin.y(x - 4, z)) / 8;
      const gz = (c.zemin.y(x, z + 4) - c.zemin.y(x, z - 4)) / 8;
      const karda = y >= KAR_SINIR_Y - 30;

      if (karda) {
        // Yamaç yerçekimi ivmesi
        vx += -gx * 9.81 * 0.92 * dt;
        vz += -gz * 9.81 * 0.92 * dt;
        // W ile baton itişi (düzlükte hareket edebilsin)
        if (egil && hiz < 14) {
          vx += fx * 3.6 * dt;
          vz += fz * 3.6 * dt;
        }
        // İleri ve yanal bileşen ayrımı (kayak kenarları yanal kaymayı sönümler → carving!)
        let vIleri = vx * fx + vz * fz;
        let vYanal = vx * rx + vz * rz;
        vYanal *= Math.exp(-(fren ? 6.5 : 4.2) * dt);

        // Sürtünme + hava direnci + kar sapanı freni
        const surt = (fren ? 7.8 : egil ? 0.32 : 0.55) + 0.0085 * vIleri * vIleri;
        vIleri = Math.sign(vIleri) * Math.max(0, Math.abs(vIleri) - surt * dt);
        vIleri = Math.min(28, Math.max(-2, vIleri));

        vx = fx * vIleri + rx * vYanal;
        vz = fz * vIleri + rz * vYanal;
      } else {
        // Kar dışına çıkınca güçlü kaya sürtünmesiyle durur
        vx *= Math.exp(-8.5 * dt);
        vz *= Math.exp(-8.5 * dt);
        if (Math.hypot(vx, vz) < 0.15) { vx = 0; vz = 0; }
      }

      // Konum güncelleme
      const nx = x + vx * dt, nz = z + vz * dt;
      const icinde = c.zemin.icinde ? c.zemin.icinde(nx, nz, 55) : c.zemin.yakin.icinde(nx, nz, 55);
      if (icinde) { x = nx; z = nz; }
      else { vx *= -0.2; vz *= -0.2; }

      // Sıçrama + zemin teması
      const zeminY = yuzey(c, x, z);
      if (!havada && g.tusuAldi('Space')) { vy = 5.2; havada = true; }
      if (havada) {
        vy -= 14.5 * dt;
        y += vy * dt;
        if (y <= zeminY) { y = zeminY; vy = 0; havada = false; }
      } else {
        y = zeminY;
      }

      // Yamaç eğimine göre kayakların öne/arkaya açısı
      const ileriEgim = Math.atan2(c.zemin.y(x + fx * 1.2, z + fz * 1.2) - c.zemin.y(x - fx * 1.2, z - fz * 1.2), 2.4);

      takim.grup.position.set(x, y, z);
      takim.grup.rotation.set(-ileriEgim, yon, -yatis * 0.7);

      const kar = c.yaya?.karakter;
      if (kar) {
        kar.grup.position.set(x, y + 0.04, z);
        // Kayakçı öne eğilmiş, dönüşte yana yatmış duruş
        kar.grup.rotation.set(0.15 - ileriEgim * 0.5, yon, -yatis);
        kar.animasyon(dt, { hiz: 0, havada });
      }

      // Kar tozu parçacıkları ve kar kayma sesi
      const guncelHiz = Math.hypot(vx, vz);
      if (karda && !havada && guncelHiz > 2.2) {
        const siddet = Math.min(1, (guncelHiz / 20) * (fren || Math.abs(don) > 0 ? 1.35 : 0.65));
        const adet = fren || Math.abs(don) > 0 ? 4 : 2;
        toz.yay(x - fx * 0.7, y, z - fz * 0.7, -vx * 0.25 + rx * don * 2.4, 0.8, -vz * 0.25 + rz * don * 2.4, adet);
        c.ses.kaymaGuncelle(siddet * 0.65);
      } else {
        c.ses.kaymaGuncelle(0);
      }
      toz.guncelle(dt);

      if (!g.fare.surukle) {
        let fark = yon - kamYon;
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        kamYon += fark * Math.min(1, dt * 4.5);
      }
    },

    kamera(c, dt) {
      const { THREE: T, kamera } = c;
      const K = KAMERALAR[kameraKipi];
      const hiz = Math.hypot(vx, vz);
      const hedefFov = 60 + Math.min(12, hiz * 0.45);
      if (Math.abs(kamera.fov - hedefFov) > 0.05) {
        kamera.fov += (hedefFov - kamera.fov) * Math.min(1, dt * 5);
        kamera.updateProjectionMatrix();
      }
      const yatay = Math.cos(kamEgim) * K.geri;
      const hx = x - Math.sin(kamYon) * yatay;
      const hz = z - Math.cos(kamYon) * yatay;
      let hy = y + K.bakYuk + Math.sin(kamEgim) * K.geri + (K.yuk - K.bakYuk) * 0.35;
      hy = Math.max(hy, yuzey(c, hx, hz) + 0.9);
      if (!kamPos) kamPos = new T.Vector3(hx, hy, hz);
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new T.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 9));
      kamPos.y = Math.max(kamPos.y, yuzey(c, kamPos.x, kamPos.z) + 0.8);
      kamera.position.copy(kamPos);
      kamera.lookAt(x + Math.sin(yon) * 1.5, y + K.bakYuk, z + Math.cos(yon) * 1.5);
    },

    konum() {
      return { x, y, z, yon, hiz: Math.hypot(vx, vz), vites: 'Kayak', rpm: 0 };
    },
  };
}
