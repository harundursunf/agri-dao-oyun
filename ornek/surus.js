// Sürüş v2: devir (RPM) benzetimi, hızlanma eğrisi, motor freni, fren→geri geçiş beklemesi,
// hıza göre direksiyon ve kendiliğinden toplanma, el freniyle/yüksek hızda kayma (drift),
// görsel süspansiyon (gaz/frende öne-arkaya, virajda yana yatma) ve duvar boyunca kayma. DOM yok.

const VITES_ESIK = [0, 7.5, 13.5, 19.5, 25.0, 32.0]; // m/s (1..5. vitesler)

export class Surus {
  constructor(zemin, dizin, bas) {
    this.zemin = zemin;
    this.dizin = dizin;
    this.bas = { ...bas };
    this.sifirla();
  }

  sifirla() {
    Object.assign(this, {
      x: this.bas.x,
      z: this.bas.z,
      yon: this.bas.yon,
      hiz: 0,
      yanalHiz: 0,
      dir: 0,
      egim: 0,
      yatis: 0,
      zeminEgim: 0,
      zeminYatis: 0,
      suspEgim: 0,
      suspYatis: 0,
      suspEgimHiz: 0,
      suspYatisHiz: 0,
      rpm: 850,
      vites: 'N',
      kayma: 0,
      gazOrani: 0,
      geriBekleme: 0,
      sonDarbe: 0,
      yakit: 100, // 0..100 % yakıt
      tekerY: null,
    });
    const y0 = this.zemin.yuzeyY ? this.zemin.yuzeyY(this.x, this.z) : this.zemin.yolY(this.x, this.z);
    this.y = y0;
    this.tekerY = [y0, y0, y0, y0];
  }

  guncelle(dt, g = {}) {
    const MAX = 29.5; // ~106 km/sa
    const MAX_GERI = 8.0;
    const Z = this.zemin;
    this.sonDarbe = 0;
    const yuzey = (px, pz) => (Z.yuzeyY ? Z.yuzeyY(px, pz) : Z.yolY(px, pz));

    const fx = Math.sin(this.yon), fz = Math.cos(this.yon);
    const rx = fz, rz = -fx; // aracın sol yönü (dir > 0 sola çevirir)

    const hOn = yuzey(this.x + fx * 1.4, this.z + fz * 1.4);
    const hArka = yuzey(this.x - fx * 1.4, this.z - fz * 1.4);
    const tan = (hOn - hArka) / 2.8;

    const oncekiHiz = this.hiz;
    const yakitVar = this.yakit > 0.05;
    const gaz = !!g.gaz && yakitVar, fren = !!g.fren, elFreni = !!g.elFreni;
    if (gaz) this.yakit = Math.max(0, this.yakit - (0.09 + Math.abs(this.hiz) * 0.005) * dt);
    this.gazOrani += ((gaz ? 1 : 0) - this.gazOrani) * Math.min(1, dt * 8);

    // 1) Hızlanma eğrisi, motor freni ve fren→geri geçişte kısa bekleme
    let a = 0;
    if (gaz) {
      this.geriBekleme = 0;
      if (this.hiz < -0.4) {
        a += 16.5; // geri giderken ileri gaz: güçlü frenleme
      } else {
        // Alt-orta hızlarda tok çekiş, son hızda yumuşayan tork eğrisi
        const oran = Math.max(0, 1 - this.hiz / MAX);
        const tork = 5.4 + 4.0 * Math.pow(oran, 0.72);
        a += tork * oran;
      }
    }

    if (fren) {
      if (this.hiz > 0.35) {
        a -= 16.5;
        this.geriBekleme = 0.28; // durunca geri vitese geçmeden önce kısa bekleme
      } else if (this.geriBekleme > 0) {
        this.geriBekleme = Math.max(0, this.geriBekleme - dt);
        this.hiz *= Math.max(0, 1 - dt * 12);
      } else {
        a -= 5.8 * Math.max(0, 1 + this.hiz / MAX_GERI);
      }
    } else if (this.hiz > -0.1) {
      this.geriBekleme = 0;
    }

    const bos = !gaz && !fren;
    // Yokuş etkisi (dururken el freni/rölanti sabit tutar)
    if (!(bos && Math.abs(this.hiz) < 0.8)) a -= 9.81 * tan * 0.85;
    this.hiz += a * dt;

    // Motor freni + yuvarlanma/hava direnci + el freni
    const motorFreni = bos ? (Math.abs(this.hiz) < 0.9 ? 6.5 : 1.15) : 0.25;
    const surt = motorFreni + 0.0042 * this.hiz * this.hiz + (elFreni ? 8.5 : 0);
    this.hiz = Math.sign(this.hiz) * Math.max(0, Math.abs(this.hiz) - surt * dt);
    this.hiz = Math.min(MAX, Math.max(-MAX_GERI, this.hiz));

    // 2) Hıza göre direksiyon ve kendiliğinden toplanma
    // dokunmatik direksiyon simidi ara değer verir (−1…1, + sola); yoksa klavye tam sağ/sol
    const direksiyonGirdi = g.direksiyon ? Math.max(-1, Math.min(1, g.direksiyon)) : (g.sol ? 1 : 0) - (g.sag ? 1 : 0);
    const maxAci = 0.56 / (1 + Math.abs(this.hiz) / 13.5);
    const hedefDir = direksiyonGirdi * maxAci;
    const toplamaHizi = direksiyonGirdi === 0 ? 3.2 + Math.abs(this.hiz) * 0.22 : 2.9;
    this.dir += Math.max(-toplamaHizi * dt, Math.min(toplamaHizi * dt, hedefDir - this.dir));

    // 3) Dönüş, yüksek hızda hafif savrulma ve el freniyle kayma (yanal hız + sönüm)
    const vAbs = Math.abs(this.hiz);
    const temelDonus = (this.hiz * Math.tan(this.dir)) / 2.6;
    const driftKatsayi = elFreni && vAbs > 3.5 ? 1.55 : vAbs > 16 ? 1.0 + ((vAbs - 16) / 18) * 0.28 : 1.0;
    const yawHizi = temelDonus * driftKatsayi;
    this.yon += yawHizi * dt;

    // Yanal savrulma kuvveti ve lastik tutunma sönümü
    const merkezKac = this.hiz * yawHizi * (elFreni ? 0.55 : vAbs > 15 ? 0.28 : 0.14);
    this.yanalHiz -= merkezKac * dt;
    const tutunma = elFreni ? 2.1 : vAbs > 17 ? 5.2 : 9.8;
    this.yanalHiz *= Math.exp(-tutunma * dt);
    if (vAbs < 0.5) this.yanalHiz *= Math.exp(-12 * dt);
    this.yanalHiz = Math.max(-11, Math.min(11, this.yanalHiz));

    // Kayma yoğunluğu (0..1; ses.js lastik sesi için)
    const hedefKayma = Math.min(
      1,
      Math.max(0, (Math.abs(this.yanalHiz) - 1.2) / 5.0) + (elFreni && vAbs > 4.5 ? 0.45 : 0),
    );
    this.kayma += (hedefKayma - this.kayma) * Math.min(1, dt * 10);

    // 4) Konum güncelleme ve duvar boyunca kayma (bina kenarı normaline göre)
    const fx2 = Math.sin(this.yon), fz2 = Math.cos(this.yon);
    const rx2 = fz2, rz2 = -fx2;
    let vx = fx2 * this.hiz + rx2 * this.yanalHiz;
    let vz = fz2 * this.hiz + rz2 * this.yanalHiz;
    let nx = this.x + vx * dt, nz = this.z + vz * dt;

    const yonIs = Math.sign(this.hiz) || 1;
    const burunX = nx + fx2 * 2.15 * yonIs, burunZ = nz + fz2 * 2.15 * yonIs;
    const solOnX = burunX + rx2 * 0.78, solOnZ = burunZ + rz2 * 0.78;
    const sagOnX = burunX - rx2 * 0.78, sagOnZ = burunZ - rz2 * 0.78;

    const haritaDisi = !(Z.icinde ? Z.icinde(nx, nz, 60) : Z.yakin.icinde(nx, nz, 60));
    const yayaEngel = Z.yayaMi?.(burunX, burunZ);
    const binaCarpti = this.dizin.icinde(burunX, burunZ) || this.dizin.icinde(solOnX, solOnZ) || this.dizin.icinde(sagOnX, sagOnZ);
    // Şantiye yığınlarında >30° dik tepeye gömülmesin: durup hafif geri kaysın
    const dikYigin = Math.abs(this.hiz) > 0.1 && (yuzey(burunX, burunZ) - yuzey(this.x, this.z)) / 2.15 > 0.58;

    if (haritaDisi || yayaEngel || dikYigin) {
      this.hiz *= dikYigin ? -0.15 : -0.22;
      this.yanalHiz *= 0.3;
    } else if (binaCarpti) {
      if (Math.abs(this.hiz) > 4.8) this.sonDarbe = Math.min(3, Math.abs(this.hiz) / 5.5);
      const kenar = this.dizin.enYakinKenar?.(burunX, burunZ, 6);
      if (kenar) {
        const { nx: wnx, nz: wnz } = kenar;
        const vn = vx * wnx + vz * wnz;
        if (vn < 0) {
          // Duvara giren bileşeni kes, teğet bileşen boyunca kaydır
          vx -= vn * wnx;
          vz -= vn * wnz;
        }
        vx *= 0.86;
        vz *= 0.86;
        const kx = this.x + vx * dt + wnx * 0.12;
        const kz = this.z + vz * dt + wnz * 0.12;
        const kBurunX = kx + fx2 * 2.1 * yonIs, kBurunZ = kz + fz2 * 2.1 * yonIs;
        if ((Z.icinde ? Z.icinde(kx, kz, 60) : Z.yakin.icinde(kx, kz, 60)) && !this.dizin.icinde(kBurunX, kBurunZ) && !Z.yayaMi?.(kBurunX, kBurunZ)) {
          this.x = kx;
          this.z = kz;
          this.hiz = vx * fx2 + vz * fz2;
          this.yanalHiz = (vx * rx2 + vz * rz2) * 0.6;
        } else {
          this.hiz *= 0.25;
          this.yanalHiz *= 0.2;
        }
      } else {
        this.hiz *= -0.2;
        this.yanalHiz *= 0.2;
      }
    } else {
      this.x = nx;
      this.z = nz;
    }

    // 5) Devir (RPM) ve sanal vites benzetimi
    const vSon = Math.abs(this.hiz);
    if (this.hiz < -0.3) {
      this.vites = 'R';
      const hedefRpm = 1000 + (vSon / MAX_GERI) * 3800 + (fren ? 500 : 0);
      this.rpm += (hedefRpm - this.rpm) * Math.min(1, dt * 8);
    } else if (vSon < 0.25 && !gaz) {
      this.vites = 'N';
      this.rpm += (850 - this.rpm) * Math.min(1, dt * 6);
    } else {
      let v = 1;
      for (let i = 1; i <= 5; i++) if (vSon >= VITES_ESIK[i - 1]) v = i;
      this.vites = v;
      const alt = VITES_ESIK[v - 1], ust = VITES_ESIK[v];
      const oran = Math.min(1, Math.max(0, (vSon - alt) / Math.max(1, ust - alt)));
      const hedefRpm = 1400 + oran * 4600 + (gaz ? 450 : 0) + this.kayma * 600;
      this.rpm += (hedefRpm - this.rpm) * Math.min(1, dt * 9);
    }

    // 6) Dört teker zemin teması + görsel yaylı süspansiyon (gaz/fren + viraj yatması)
    const k = 1 - Math.exp(-dt * 11);
    const gx = Math.sin(this.yon), gz = Math.cos(this.yon);
    const T = (u, w) => yuzey(this.x + gx * u + gz * w, this.z + gz * u - gx * w);
    const sOn = T(1.30, 0.80), sgOn = T(1.30, -0.80), sArka = T(-1.28, 0.80), sgArka = T(-1.28, -0.80);
    this.tekerY = [sOn, sgOn, sArka, sgArka];
    const hedefY = Math.max((sOn + sgOn + sArka + sgArka) / 4, yuzey(this.x, this.z));
    this.y += (hedefY - this.y) * Math.min(1, k * 2);

    this.zeminEgim += (Math.atan2((sOn + sgOn - sArka - sgArka) / 2, 2.58) - this.zeminEgim) * k;
    this.zeminYatis += (Math.atan2((sOn + sArka - sgOn - sgArka) / 2, 1.60) - this.zeminYatis) * k;

    // Yaylı süspansiyon: hızlanmada burun hafif kalkar (+egim), frende öne çöker (-egim); virajda dışa yatar
    const ivme = dt > 1e-4 ? (this.hiz - oncekiHiz) / dt : 0;
    const hedefSuspEgim = Math.max(-0.055, Math.min(0.045, ivme * 0.0038));
    const yanalIvme = this.hiz * yawHizi + this.yanalHiz * 0.8;
    const hedefSuspYatis = Math.max(-0.075, Math.min(0.075, -yanalIvme * 0.0085));

    // Sönümlü yay integrasyonu
    const yay = 42, sonum = 9.5;
    this.suspEgimHiz += ((hedefSuspEgim - this.suspEgim) * yay - this.suspEgimHiz * sonum) * dt;
    this.suspEgim += this.suspEgimHiz * dt;
    this.suspYatisHiz += ((hedefSuspYatis - this.suspYatis) * yay - this.suspYatisHiz * sonum) * dt;
    this.suspYatis += this.suspYatisHiz * dt;

    this.egim = this.zeminEgim + this.suspEgim;
    this.yatis = this.zeminYatis + this.suspYatis;
  }
}
