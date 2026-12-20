// Balon turu kipi: Space brülör (zarf ısınır → yükselir), S hava boşaltma (hızlı iniş),
// yüksekliğe göre yön değiştiren rüzgâr, yumuşak/sert iniş sarsıntısı, uzak arazi üstünde uçuş,
// serbest dönen 3. şahıs + sepetten bakış (C), sabah saatlerinde gökte süzülen süs balonları.
import { balonOlustur, balonAlaniKur, BALON_ALANI } from '../balon.js';
import { AYAR } from '../sahne.js';

// Yüksekliğe göre rüzgâr vektörü (gerçek sıcak hava balonları gibi irtifa seçilerek yön seçilir)
function ruzgarVektoru(rakim) {
  // 1600 m'de doğu-kuzeydoğu (saraya/dağa), 2200 m'de kuzeydoğu (Ağrı Dağı'na),
  // 3000 m'de kuzeybatı (ovaya dönüş), 3900+ m'de güneybatı
  const aci = 1.05 - ((rakim - 1600) / 1400) * 1.45;
  const hiz = 2.8 + Math.min(5.2, Math.max(0, (rakim - 1600) / 550));
  const vx = Math.sin(aci) * hiz;
  const vz = -Math.cos(aci) * hiz;
  const yonAd = (() => {
    const d = ((Math.atan2(vx, -vz) * 180) / Math.PI + 360) % 360;
    const adlar = ['K', 'KD', 'D', 'GD', 'G', 'GB', 'B', 'KB'];
    return adlar[Math.round(d / 45) % 8];
  })();
  return { vx, vz, hiz, yonAd };
}

export function balonKipiKur(ctx) {
  const { THREE, sahne, zemin, etkilesim } = ctx;
  const malzeme = (tur, oz) => AYAR.malzeme?.(tur, oz, THREE) ?? new THREE.MeshLambertMaterial(oz);

  // Kalkış alanı (rüzgâr tulumu + ahşap çit)
  const alan = balonAlaniKur(zemin, malzeme);
  sahne.add(alan.grup);

  // Oyuncu balonu
  const balon = balonOlustur({ paletIdx: 0, sade: false, olcek: 1 });
  let x = BALON_ALANI.x, z = BALON_ALANI.z;
  let y = zemin.y(x, z);
  let vx = 0, vy = 0, vz = 0;
  let isi = 44; // ön ısıtmalı zarf (Space'e basınca gecikmeden yükselir; ~48 denge noktası)
  let yon = 0.65;
  let sarsinti = 0, kamKipi = 0, kamYon = 0.65, kamEgim = 0.16, ilkKare = true, kamPos = null;
  let yanma = 0;

  balon.grup.position.set(x, y, z);
  sahne.add(balon.grup);

  // Sabah göğünde süzülen 5 süs balonu
  const susGrup = new THREE.Group();
  susGrup.name = 'sus_balonlari';
  const susVeri = [
    { x0: -1750, z0: -2800, y0: 1840, r: 220, faz: 0.4, palet: 1 },
    { x0: -900,  z0: -1650, y0: 1960, r: 260, faz: 1.9, palet: 2 },
    { x0: -3100, z0: -1550, y0: 1890, r: 190, faz: 3.1, palet: 3 },
    { x0: -200,  z0: -500,  y0: 2120, r: 280, faz: 4.5, palet: 4 },
    { x0: -1500, z0: -3600, y0: 2040, r: 240, faz: 5.4, palet: 0 },
  ].map((s) => {
    const b = balonOlustur({ paletIdx: s.palet, sade: true, olcek: 0.92 });
    b.grup.position.set(s.x0, s.y0, s.z0);
    susGrup.add(b.grup);
    return { ...s, b };
  });
  sahne.add(susGrup);

  let susZaman = 0;
  function susGuncelle(dt, saatDegeri = null) {
    // Saat bilgisi varsa sabah saatlerinde (05:00–11:30) görünür; saat yoksa (varsayılan gündüz) hep süzülür
    const gorunur = saatDegeri === null ? true : (saatDegeri >= 5.0 && saatDegeri <= 11.5);
    susGrup.visible = gorunur;
    if (!gorunur) return;
    susZaman += dt;
    for (const s of susVeri) {
      const a = susZaman * 0.015 + s.faz;
      const sx = s.x0 + Math.cos(a) * s.r;
      const sz = s.z0 + Math.sin(a) * s.r * 0.7;
      const sy = Math.max(zemin.y(sx, sz) + 55, s.y0 + Math.sin(susZaman * 0.25 + s.faz) * 28);
      s.b.grup.position.set(sx, sy, sz);
      // Ara sıra brülör alevi parlasın
      const ates = Math.sin(susZaman * 0.7 + s.faz * 2) > 0.72 ? 0.85 : 0;
      s.b.alevGuncelle(ates, dt);
    }
    // Kalkış alanındaki rüzgâr tulumu hafif dalgalansın
    if (alan.tulum) alan.tulum.rotation.y = Math.sin(susZaman * 1.4) * 0.14;
  }

  // Balona bin / balondan in etkileşimleri
  etkilesim.ekle({
    id: 'balona-bin',
    x: () => x,
    z: () => z,
    r: 5.5,
    yazi: (c) => (c.ekonomi && !c.ekonomi.isAcikMi('balon') ? `F · Balon bileti (${c.ekonomi.fiyat('balon').toLocaleString('tr-TR')} ₺)` : 'F · Balona bin'),
    kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: (c) => { if (c.ekonomi && !c.ekonomi.kilitBildir('balon')) return; c.kip.gec('balon'); }, // bilet alınmadan binilmez
  });

  etkilesim.ekle({
    id: 'balondan-in',
    x: () => x,
    z: () => z,
    r: 12,
    yazi: 'F · Balondan in',
    kosul: (c) => c.kip.aktifAd === 'balon' && y <= zemin.y(x, z) + 0.7 && Math.abs(vy) < 1.0,
    eylem: (c) => c.kip.gec('yaya', { x: x + 2.4, z: z + 2.4, yon }),
  });

  return {
    ad: 'balon',
    balon,
    susGrup,
    susGuncelle,

    gir(c) {
      kamKipi = 0;
      kamYon = yon;
      kamEgim = 0.16;
      ilkKare = true;
      const kar = c.yaya?.karakter;
      if (kar) {
        kar.grup.visible = true;
        kar.animasyon(0, { hiz: 0 });
      }
      c.hud.ipucuAyarla(
        '<kbd>Boşluk</kbd> brülör (yüksel) · <kbd>S</kbd> hava boşalt (in) · <kbd>A</kbd><kbd>D</kbd> sepeti çevir<br>' +
        '<kbd>Fare</kbd> kamera · <kbd>C</kbd> dış / sepet · <kbd>F</kbd> yere inince çık · <kbd>H</kbd> harita',
      );
    },

    cik(c) {
      yanma = 0;
      balon.alevGuncelle(0, 0.016);
      c.ses.brulorGuncelle(0);
      const kar = c.yaya?.karakter;
      if (kar) kar.grup.visible = false;
    },

    guncelle(c, dt) {
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kamKipi = (kamKipi + 1) % 2;
      if (g.fare.surukle) {
        kamYon -= g.fare.dx * 0.0055;
        kamEgim = Math.max(-0.55, Math.min(1.15, kamEgim + g.fare.dy * 0.005));
      }

      const brulor = !!g.basili.elFreni || !!g.basili.Space; // Space = brülör
      const bosalt = !!g.basili.fren;                        // S = hava boşaltma
      const don = (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0);
      yon += don * 0.9 * dt;

      // Sıcaklık modeli (Space ısıtır, doğal olarak yavaş soğur, S hızlı boşaltır)
      const irtifaSoguma = 5.2 + Math.max(0, (y - 2000) / 1500) * 1.6;
      if (brulor) isi = Math.min(100, isi + 27 * dt);
      else isi = Math.max(0, isi - irtifaSoguma * dt);
      if (bosalt) isi = Math.max(0, isi - 46 * dt);

      yanma += ((brulor ? 1 : 0) - yanma) * Math.min(1, dt * 12);
      balon.alevGuncelle(yanma, dt);
      c.ses.brulorGuncelle(yanma);

      // Kaldırma kuvveti (isi ≈ 48 denge; üstünde yükselir, altında alçalır; S valfi anında tırmanışı keser)
      const tavanFaktor = y > 5600 ? Math.max(0, 1 - (y - 5600) / 300) : 1;
      const dengeIsi = 48 + Math.max(0, (y - 1600) / 260); // yüksek irtifada hava incelir
      const kaldirma = (isi - dengeIsi) * 0.145 * tavanFaktor - (bosalt ? 2.4 : 0);
      vy += kaldirma * dt;
      vy *= Math.exp(-0.85 * dt);
      vy = Math.max(-6.5, Math.min(6.2, vy));

      const zeminY = zemin.y(x, z);
      const havada = y > zeminY + 0.15 || vy > 0.05;

      // Yüksekliğe göre rüzgâr sürüklenmesi
      const ruz = ruzgarVektoru(y);
      if (havada) {
        vx += (ruz.vx - vx) * Math.min(1, dt * 0.9);
        vz += (ruz.vz - vz) * Math.min(1, dt * 0.9);
      } else {
        vx *= Math.exp(-6 * dt);
        vz *= Math.exp(-6 * dt);
      }

      // Uzak ızgara sınırına kadar serbest uçuş!
      const nx = x + vx * dt, nz = z + vz * dt;
      if (zemin.uzak.icinde(nx, nz, 800)) {
        x = nx; z = nz;
      } else {
        vx *= -0.4; vz *= -0.4;
      }

      y += vy * dt;
      const yeniZeminY = zemin.y(x, z);
      if (y <= yeniZeminY) {
        if (vy < -2.2) {
          // Sert iniş sarsıntısı + hafif sekme
          sarsinti = Math.min(1.0, Math.abs(vy) / 5.0);
          c.ses.kapiSesi(true);
          vy = Math.abs(vy) * 0.22;
        } else {
          vy = 0;
        }
        y = yeniZeminY;
      }
      if (sarsinti > 0) sarsinti = Math.max(0, sarsinti - dt * 2.4);

      const sarsX = sarsinti > 0 ? (Math.random() - 0.5) * sarsinti * 0.45 : 0;
      const sarsZ = sarsinti > 0 ? (Math.random() - 0.5) * sarsinti * 0.45 : 0;

      balon.grup.position.set(x + sarsX, y, z + sarsZ);
      balon.grup.rotation.set(vz * 0.012, yon, -vx * 0.012);

      // Karakter sepetin içinde ayakta durur (dış kamerada görünür, sepet kamerasında gizli)
      const kar = c.yaya?.karakter;
      if (kar) {
        kar.grup.visible = kamKipi === 0;
        kar.grup.position.set(x + sarsX, y + 0.14, z + sarsZ);
        kar.grup.rotation.set(0, yon, 0);
      }

      // Havada hafif rüzgâr sesi
      const yukseklikFark = Math.max(0, y - yeniZeminY);
      c.ses.ruzgarGuncelle(y, havada ? Math.min(0.65, yukseklikFark / 450) : 0);
    },

    kamera(c, dt) {
      const { THREE: T, kamera } = c;
      if (Math.abs(kamera.fov - 62) > 0.05) {
        kamera.fov += (62 - kamera.fov) * Math.min(1, dt * 6);
        kamera.updateProjectionMatrix();
      }
      const sarsY = sarsinti > 0 ? (Math.random() - 0.5) * sarsinti * 0.35 : 0;

      if (kamKipi === 1) {
        // Sepetten 360° panoramik bakış
        const gozY = y + 1.65 + sarsY;
        kamera.position.set(x, gozY, z);
        const bx = x + Math.sin(kamYon) * Math.cos(kamEgim) * 30;
        const by = gozY - Math.sin(kamEgim) * 30;
        const bz = z + Math.cos(kamYon) * Math.cos(kamEgim) * 30;
        kamera.lookAt(bx, by, bz);
        return;
      }

      // Dışarıdan serbest dönen 3. şahıs kamera (balonun tamamını ve ufku gösterir)
      const geri = 36;
      const yatay = Math.cos(kamEgim) * geri;
      const hx = x - Math.sin(kamYon) * yatay;
      const hz = z - Math.cos(kamYon) * yatay;
      let hy = y + 12.5 + Math.sin(kamEgim) * geri;
      hy = Math.max(hy, zemin.y(hx, hz) + 2.0);
      if (!kamPos) kamPos = new T.Vector3(hx, hy, hz);
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new T.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 6));
      kamPos.y = Math.max(kamPos.y, zemin.y(kamPos.x, kamPos.z) + 1.8);
      kamera.position.copy(kamPos);
      kamera.lookAt(x, y + 10.5 + sarsY, z);
    },

    konum() {
      const ruz = ruzgarVektoru(y);
      return {
        x, y, z, yon,
        hiz: Math.hypot(vx, vz),
        vites: `Balon · ${ruz.yonAd}`,
        rpm: 0,
      };
    },
  };
}
