// Araç kipi: Sürüş v2, Kamera v2 (hıza göre FOV 60→72°, yaylı gecikme, viraja önden bakış,
// bina içi koruma, C ile kamera, fareyle geçici çevirme), motor/kayma sesi ve F ile inme.

const KAMERALAR = [
  { ad: 'Yakın', geri: 8.6, yuk: 3.1, bakIleri: 4.5, bakYuk: 1.35 },
  { ad: 'Geniş', geri: 16.5, yuk: 6.4, bakIleri: 6.5, bakYuk: 1.8 },
  { ad: 'Yüksek', geri: 48, yuk: 34, bakIleri: 8, bakYuk: 2.0 },
];

export function aracKipiKur() {
  let kameraKipi = 0;
  let ilkKare = true;
  let fareAci = 0, fareEgim = 0, fareBekleme = 0;
  let hedefFov = 60, simdiFov = 60;
  let etkId = null;

  return {
    ad: 'arac',

    gir(ctx) {
      ilkKare = true;
      fareAci = 0; fareEgim = 0; fareBekleme = 0;
      ctx.hud.ipucuAyarla(
        '<kbd>W</kbd><kbd>S</kbd> gaz/fren · <kbd>A</kbd><kbd>D</kbd> yön · <kbd>Boşluk</kbd> el freni<br>' +
        '<kbd>F</kbd> in · <kbd>C</kbd> kamera · <kbd>Fare</kbd> bak · <kbd>M</kbd> ses · <kbd>R</kbd> başa dön',
      );
      if (!etkId) {
        etkId = ctx.etkilesim.ekle({
          id: 'arabadan-in',
          x: (c) => c.d.surus.x,
          z: (c) => c.d.surus.z,
          r: 6,
          yazi: 'F · Arabadan in',
          kosul: (c) => c.kip.aktifAd === 'arac' && Math.abs(c.d.surus.hiz) < 5.5,
          eylem: (c) => {
            const s = c.d.surus;
            s.hiz = 0; s.yanalHiz = 0; s.kayma = 0;
            c.ses.kapiSesi(true);
            // Sürücü kapısı (sol taraf) boşsa orada, bina varsa sağ tarafta belir
            const fx = Math.sin(s.yon), fz = Math.cos(s.yon);
            const lx = fz, lz = -fx;
            let px = s.x + lx * 2.1, pz = s.z + lz * 2.1;
            if (c.d.dizin.icinde(px, pz)) { px = s.x - lx * 2.1; pz = s.z - lz * 2.1; }
            if (c.d.dizin.icinde(px, pz)) { px = s.x - fx * 3.0; pz = s.z - fz * 3.0; }
            c.kip.gec('yaya', { x: px, z: pz, yon: s.yon });
          },
        });
      }
    },

    cik(ctx) {
      ctx.ses.motorGuncelle(850, 0, false);
      ctx.ses.kaymaGuncelle(0);
    },

    guncelle(ctx, dt) {
      const { surus, araba } = ctx.d;
      const g = ctx.girdi;

      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.tusuAldi('KeyR')) {
        surus.sifirla();
        ilkKare = true;
        ctx.hud.varisSifirla();
      }

      surus.guncelle(dt, g.basili);

      // Araba mesh ve tekerlekler
      araba.grup.position.set(surus.x, surus.y, surus.z);
      araba.grup.rotation.set(-surus.egim, surus.yon, surus.yatis);
      for (const t of araba.tekerler) t.rotation.x += (surus.hiz * dt) / (araba.tekerYaricap ?? 0.34);
      for (const o of araba.onlar) o.rotation.y = surus.dir;

      // Ses: motor (RPM + gaz) ve kayma
      ctx.ses.motorGuncelle(surus.rpm, surus.gazOrani, true);
      ctx.ses.kaymaGuncelle(surus.kayma);
    },

    kamera(ctx, dt) {
      const { THREE, kamera, zemin, d, girdi } = ctx;
      const s = d.surus;
      const K = KAMERALAR[kameraKipi];

      // Fare sürüklemesi ile geçici çevirme; bırakınca ve giderken arkaya yumuşak dönüş
      if (girdi.fare.surukle) {
        fareAci -= girdi.fare.dx * 0.006;
        fareEgim = Math.max(-0.22, Math.min(0.65, fareEgim + girdi.fare.dy * 0.0045));
        fareBekleme = 1.4;
      } else if (fareBekleme > 0) {
        fareBekleme = Math.max(0, fareBekleme - dt);
      } else {
        const donus = Math.abs(s.hiz) > 1.5 ? 3.5 : 1.4;
        fareAci *= Math.exp(-donus * dt);
        fareEgim *= Math.exp(-donus * dt);
      }

      // Hıza göre FOV (60° → 72°)
      const hizOran = Math.min(1, Math.abs(s.hiz) / 28);
      hedefFov = 60 + 12 * hizOran;
      simdiFov += (hedefFov - simdiFov) * Math.min(1, dt * 5);
      if (Math.abs(kamera.fov - simdiFov) > 0.02) {
        kamera.fov = simdiFov;
        kamera.updateProjectionMatrix();
      }

      const aci = s.yon + fareAci;
      const fx = Math.sin(aci), fz = Math.cos(aci);
      const geri = K.geri * (1 + hizOran * 0.08);
      const yuk = K.yuk + fareEgim * geri * 0.65;

      let hx = s.x - fx * geri;
      let hz = s.z - fz * geri;
      let hy = s.y + yuk;

      // Bina içine girmeme: araç ile kamera arasında duvar varsa öne yaklaş
      if (kameraKipi < 2) {
        const tKes = d.dizin.kesisim?.(s.x, s.z, hx, hz);
        if (tKes !== null && tKes !== undefined) {
          const oran = Math.max(0.28, tKes * 0.86);
          hx = s.x + (hx - s.x) * oran;
          hz = s.z + (hz - s.z) * oran;
          hy = s.y + Math.max(1.8, yuk * (0.65 + 0.35 * oran));
        }
      }

      const yuzeyY = zemin.yuzeyY ? zemin.yuzeyY(hx, hz) : zemin.y(hx, hz);
      hy = Math.max(hy, yuzeyY + 1.45);

      if (!this._kamPos) this._kamPos = new THREE.Vector3(hx, hy, hz);
      if (ilkKare) {
        this._kamPos.set(hx, hy, hz);
        ilkKare = false;
      } else {
        const takip = girdi.fare.surukle ? 14 : 6.2;
        this._kamPos.lerp(new THREE.Vector3(hx, hy, hz), 1 - Math.exp(-dt * takip));
      }
      const sonYuzey = zemin.yuzeyY ? zemin.yuzeyY(this._kamPos.x, this._kamPos.z) : zemin.y(this._kamPos.x, this._kamPos.z);
      this._kamPos.y = Math.max(this._kamPos.y, sonYuzey + 1.35);

      // Viraja hafif önden bakış
      const ax = Math.sin(s.yon), az = Math.cos(s.yon);
      const solX = az, solZ = -ax;
      const virajBak = s.dir * Math.min(1, Math.abs(s.hiz) / 10) * 3.0;
      const bakX = s.x + ax * K.bakIleri + solX * virajBak;
      const bakZ = s.z + az * K.bakIleri + solZ * virajBak;

      kamera.position.copy(this._kamPos);
      kamera.lookAt(bakX, s.y + K.bakYuk, bakZ);
    },

    konum(ctx) {
      const s = ctx.d.surus;
      return { x: s.x, y: s.y, z: s.z, yon: s.yon, hiz: Math.abs(s.hiz), vites: s.vites, rpm: s.rpm };
    },
  };
}
