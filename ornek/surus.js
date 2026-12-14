// Sürüş v3: devir (RPM) benzetimi, hızlanma eğrisi, motor freni, fren→geri geçiş beklemesi,
// hıza göre direksiyon ve kendiliğinden toplanma, el freniyle/yüksek hızda kayma (drift),
// görsel süspansiyon (gaz/frende öne-arkaya, virajda yana yatma) ve duvar boyunca kayma. DOM yok.
// v3: zemin türü (zemin.zeminTuru / zemin.camur): tutunma, yuvarlanma direnci, çekiş sınırı ve patinaj (tekerler boşa döner).
//     Kasaba arabası çamurda neredeyse saplanır; AraziSurus (4x4) dört teker ayrı yaylı süspansiyon, 4H/4L ve çamur batması.

const VITES_ESIK = [0, 7.5, 13.5, 19.5, 25.0, 32.0]; // m/s (1..5. vitesler)

// Zemin türüne göre tutunma (1 = kuru asfalt), yuvarlanma direnci (m/s²) ve pürüz (4x4 süspansiyonu için tümsek genliği, m)
export const ZEMIN = {
  asfalt:    { mu: 1.0,  direnc: 0,    puruz: 0 },
  stabilize: { mu: 0.8,  direnc: 0.28, puruz: 0.045 },
  toprak:    { mu: 0.72, direnc: 0.42, puruz: 0.065 },
  cayir:     { mu: 0.6,  direnc: 0.7,  puruz: 0.05 },
  kaya:      { mu: 0.82, direnc: 0.5,  puruz: 0.11 },
  camur:     { mu: 0.62, direnc: 0.45, puruz: 0.07 }, // taban; çamurun kendisi ayrıca (yoğunluk 0..1, oz.camurMu / camurDirenc)
};

// Kasaba arabası: önden çekişli, ince lastik (asfaltta v2 ile birebir aynı davranış)
const ARABA = {
  max: 29.5, maxGeri: 8.0, torkTaban: 5.4, torkEk: 4.0,
  cekis: 10.0,       // çekiş sınırı (m/s², kuru asfaltta): motor bunu aşarsa teker patinaj yapar
  fren: 16.5,
  camurMu: 0.17,     // tam çamurda tutunma
  camurDirenc: 1.0,  // çamur direnci çarpanı (ince lastik batar)
  kazmaCeza: 0.5,    // patinajda çamuru kazıyıp tutunmayı kaybetme
  burun: 2.15, yariEn: 0.78, aks: 2.6, dikEsik: 0.58,
};

// basit değer gürültüsü (pürüz/tümsek): 0..1
const _h = (i, j) => { let h = Math.imul(i ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(j + 0x165667b1, 0xc2b2ae35); h ^= h >>> 15; h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 13; return (h >>> 0) / 4294967296; };
function _gurultu(x, z) {
  const i = Math.floor(x), j = Math.floor(z), fx = x - i, fz = z - j, ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  const a = _h(i, j), b = _h(i + 1, j), c = _h(i, j + 1), d = _h(i + 1, j + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}
export function puruz(x, z, genlik) {
  if (!genlik) return 0;
  return genlik * (_gurultu(x * 0.55, z * 0.55) * 0.6 + _gurultu(x * 1.7 + 13.1, z * 1.7 - 7.3) * 0.4 - 0.5) * 2;
}

export class Surus {
  constructor(zemin, dizin, bas, oz = {}) {
    this.zemin = zemin;
    this.dizin = dizin;
    this.bas = { ...bas };
    this.oz = { ...ARABA, ...oz };
    this.l4 = false; // 4x4 düşük vites (yalnız AraziSurus kullanır)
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
      patinaj: 0,      // 0..1 tekerlerin boşa dönme oranı
      tekerHizi: 0,    // teker çevre hızı (m/s; patinajda araç hızından büyük)
      zeminTur: 'asfalt',
      camurYog: 0,
      mu: 1,
      temas: 1,        // yere değen teker oranı (havadayken çekiş yok)
    });
    const y0 = this.zemin.yuzeyY ? this.zemin.yuzeyY(this.x, this.z) : this.zemin.yolY(this.x, this.z);
    this.y = y0;
    this.tekerY = [y0, y0, y0, y0];
  }

  // aracın altındaki zemin: tür, çamur yoğunluğu, tutunma ve direnç
  zeminOku(x = this.x, z = this.z) {
    const Z = this.zemin;
    const tur = Z.zeminTuru?.(x, z) ?? 'asfalt';
    const T = ZEMIN[tur] ?? ZEMIN.asfalt;
    let camur = Z.camur?.(x, z);
    if (camur === undefined || camur === null) camur = tur === 'camur' ? 1 : 0;
    camur = Math.max(0, Math.min(1, camur || 0));
    this.zeminTur = tur;
    this.camurYog = camur;
    this.mu = T.mu + (this.oz.camurMu - T.mu) * camur;
    return T;
  }

  // vites ve en yüksek hız (4x4 düşük viteste kısa oranlar)
  _oranlar() {
    const o = this.oz;
    if (this.l4 && o.l4Max) return { MAX: o.l4Max, tork: o.l4Tork ?? 2.3, esik: VITES_ESIK.map((v) => (v * o.l4Max) / 32) };
    return { MAX: o.max, tork: 1, esik: VITES_ESIK };
  }

  guncelle(dt, g = {}) {
    const o = this.oz;
    const { MAX, tork: torkCarpan, esik: ESIK } = this._oranlar();
    const MAX_GERI = o.maxGeri;
    const Z = this.zemin;
    this.sonDarbe = 0;
    const yuzey = (px, pz) => (Z.yuzeyY ? Z.yuzeyY(px, pz) : Z.yolY(px, pz));

    const fx = Math.sin(this.yon), fz = Math.cos(this.yon);
    const rx = fz, rz = -fx; // aracın sol yönü (dir > 0 sola çevirir)

    const hOn = yuzey(this.x + fx * 1.4, this.z + fz * 1.4);
    const hArka = yuzey(this.x - fx * 1.4, this.z - fz * 1.4);
    const tan = (hOn - hArka) / 2.8;

    const T = this.zeminOku();
    const mu = this.mu, camur = this.camurYog, temas = this.temas;

    const oncekiHiz = this.hiz;
    const yakitVar = this.yakit > 0.05;
    const gaz = !!g.gaz && yakitVar, fren = !!g.fren, elFreni = !!g.elFreni;
    if (gaz) this.yakit = Math.max(0, this.yakit - (0.09 + Math.abs(this.hiz) * 0.005) * dt);
    this.gazOrani += ((gaz ? 1 : 0) - this.gazOrani) * Math.min(1, dt * 8);

    // çekiş sınırı: tutunma × lastik; patinajda çamuru kazıyan teker daha da tutunamaz (4L kontrollü döner: ceza az)
    const kazma = o.kazmaCeza * (this.l4 ? 0.25 : 1) * this.patinaj * camur;
    const cekisSiniri = o.cekis * mu * (this.l4 ? (o.l4Tutunma ?? 1) : 1) * (1 - kazma) * temas;
    const frenSiniri = Math.min(o.fren, 17 * mu * temas + 0.4);

    // 1) Hızlanma eğrisi, motor freni ve fren→geri geçişte kısa bekleme
    let a = 0, patHedef = 0;
    if (gaz) {
      this.geriBekleme = 0;
      if (this.hiz < -0.4) {
        a += frenSiniri; // geri giderken ileri gaz: güçlü frenleme
      } else {
        // Alt-orta hızlarda tok çekiş, son hızda yumuşayan tork eğrisi
        const oran = Math.max(0, 1 - this.hiz / MAX);
        let aMotor = (o.torkTaban + o.torkEk * Math.pow(oran, 0.72)) * oran * torkCarpan;
        if (aMotor > cekisSiniri) {
          patHedef = Math.min(1, ((aMotor - cekisSiniri) / Math.max(0.6, cekisSiniri)) * 1.6) * (this.l4 ? 0.45 : 1); // 4L: kısa oran, teker yavaş ve kontrollü döner
          aMotor = cekisSiniri;
        }
        a += aMotor;
      }
    }
    this.patinaj += (patHedef - this.patinaj) * Math.min(1, dt * (patHedef > this.patinaj ? 7 : 3));

    if (fren) {
      if (this.hiz > 0.35) {
        a -= frenSiniri;
        this.geriBekleme = 0.28; // durunca geri vitese geçmeden önce kısa bekleme
      } else if (this.geriBekleme > 0) {
        this.geriBekleme = Math.max(0, this.geriBekleme - dt);
        this.hiz *= Math.max(0, 1 - dt * 12);
      } else {
        a -= Math.min(5.8 * Math.max(0, 1 + this.hiz / MAX_GERI) * torkCarpan, cekisSiniri);
      }
    } else if (this.hiz > -0.1) {
      this.geriBekleme = 0;
    }

    const bos = !gaz && !fren;
    // Yokuş etkisi (dururken el freni/rölanti sabit tutar; çamurda yokuşta durulamaz, yavaşça geri kayar)
    if (!(bos && Math.abs(this.hiz) < 0.8) || camur > 0.55) a -= 9.81 * tan * 0.85 * (bos && Math.abs(this.hiz) < 0.8 ? 0.35 * camur : 1);
    this.hiz += a * dt;

    // Motor freni + yuvarlanma/hava direnci + el freni + zemin direnci (toprak, çayır) + çamur (hızla artan)
    const motorFreni = bos ? (Math.abs(this.hiz) < 0.9 ? 6.5 : 1.15 * (this.l4 ? 2.6 : 1)) : 0.25;
    const zeminDirenc = T.direnc * (1 - camur) + o.camurDirenc * camur * (1.25 + 0.9 * Math.abs(this.hiz));
    const surt = motorFreni + 0.0042 * this.hiz * this.hiz + (elFreni ? Math.min(8.5, 9 * mu + 0.5) : 0) + zeminDirenc;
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
    //    Kaygan zeminde (çamur, çayır) ön tekerler tam kavramaz (az döner) ve gövde yana kayar.
    const vAbs = Math.abs(this.hiz);
    const temelDonus = (this.hiz * Math.tan(this.dir)) / o.aks;
    const driftKatsayi = elFreni && vAbs > 3.5 ? 1.55 : vAbs > 16 ? 1.0 + ((vAbs - 16) / 18) * 0.28 : 1.0;
    const donusTutunma = (0.35 + 0.65 * Math.min(1, mu)) * (0.25 + 0.75 * temas);
    const yawHizi = temelDonus * driftKatsayi * donusTutunma;
    this.yon += yawHizi * dt;

    // Yanal savrulma kuvveti ve lastik tutunma sönümü
    const merkezKac = this.hiz * yawHizi * (elFreni ? 0.55 : vAbs > 15 ? 0.28 : 0.14) * (1 + (1 - Math.min(1, mu)) * 1.4);
    this.yanalHiz -= merkezKac * dt;
    // çamurda yan eğimde gövde yavaşça aşağı kayar
    if (camur > 0.05 && mu < 0.9) {
      const hSol = yuzey(this.x + rx * 0.9, this.z + rz * 0.9), hSag = yuzey(this.x - rx * 0.9, this.z - rz * 0.9);
      this.yanalHiz -= 9.81 * ((hSol - hSag) / 1.8) * (1 - mu) * 0.55 * dt;
    }
    const tutunma = (elFreni ? 2.1 : vAbs > 17 ? 5.2 : 9.8) * (0.18 + 0.82 * Math.min(1, mu)) * (0.2 + 0.8 * temas);
    this.yanalHiz *= Math.exp(-tutunma * dt);
    if (vAbs < 0.5 && camur < 0.3) this.yanalHiz *= Math.exp(-12 * dt);
    this.yanalHiz = Math.max(-11, Math.min(11, this.yanalHiz));

    // Kayma yoğunluğu (0..1; ses.js lastik sesi için — yalnız sert zeminde cıyaklar)
    const sertZemin = mu > 0.75 ? 1 : 0;
    const hedefKayma = Math.min(
      1,
      Math.max(0, (Math.abs(this.yanalHiz) - 1.2) / 5.0) + (elFreni && vAbs > 4.5 ? 0.45 : 0),
    ) * sertZemin;
    this.kayma += (hedefKayma - this.kayma) * Math.min(1, dt * 10);

    // 4) Konum güncelleme ve duvar boyunca kayma (bina kenarı normaline göre)
    const fx2 = Math.sin(this.yon), fz2 = Math.cos(this.yon);
    const rx2 = fz2, rz2 = -fx2;
    let vx = fx2 * this.hiz + rx2 * this.yanalHiz;
    let vz = fz2 * this.hiz + rz2 * this.yanalHiz;
    let nx = this.x + vx * dt, nz = this.z + vz * dt;

    const yonIs = Math.sign(this.hiz) || 1;
    const B = o.burun, E = o.yariEn;
    const burunX = nx + fx2 * B * yonIs, burunZ = nz + fz2 * B * yonIs;
    const solOnX = burunX + rx2 * E, solOnZ = burunZ + rz2 * E;
    const sagOnX = burunX - rx2 * E, sagOnZ = burunZ - rz2 * E;

    const haritaDisi = !(Z.icinde ? Z.icinde(nx, nz, 60) : Z.yakin.icinde(nx, nz, 60));
    const yayaEngel = Z.yayaMi?.(burunX, burunZ);
    const ekEngel = Z.engelMi ? (Z.engelMi(burunX, burunZ) || Z.engelMi(solOnX, solOnZ) || Z.engelMi(sagOnX, sagOnZ)) : false;
    const binaCarpti = this.dizin.icinde(burunX, burunZ) || this.dizin.icinde(solOnX, solOnZ) || this.dizin.icinde(sagOnX, sagOnZ);
    // Şantiye yığınlarında dik tepeye gömülmesin: durup hafif geri kaysın
    const dikYigin = Math.abs(this.hiz) > 0.1 && (yuzey(burunX, burunZ) - yuzey(this.x, this.z)) / B > o.dikEsik;

    if (haritaDisi || yayaEngel || dikYigin) {
      this.hiz *= dikYigin ? -0.15 : -0.22;
      this.yanalHiz *= 0.3;
    } else if (binaCarpti || ekEngel) {
      if (Math.abs(this.hiz) > 4.8) this.sonDarbe = Math.min(3, Math.abs(this.hiz) / 5.5);
      const kenar = binaCarpti ? this.dizin.enYakinKenar?.(burunX, burunZ, 6) : null;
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
        const kBurunX = kx + fx2 * (B - 0.05) * yonIs, kBurunZ = kz + fz2 * (B - 0.05) * yonIs;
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

    // teker çevre hızı: patinajda araç hızından hızlı döner (görsel dönüş, çamur fışkırması, ses)
    this.tekerHizi = this.hiz + (gaz && this.hiz > -0.4 ? 1 : fren && this.hiz <= 0.35 && this.geriBekleme <= 0 ? -1 : 0) * this.patinaj * (this.l4 ? 4.5 : 9);

    // 5) Devir (RPM) ve sanal vites benzetimi
    const vSon = Math.abs(this.hiz);
    if (this.hiz < -0.3) {
      this.vites = 'R';
      const hedefRpm = 1000 + (vSon / MAX_GERI) * 3800 + (fren ? 500 : 0) + this.patinaj * 1800;
      this.rpm += (hedefRpm - this.rpm) * Math.min(1, dt * 8);
    } else if (vSon < 0.25 && !gaz) {
      this.vites = 'N';
      this.rpm += (850 - this.rpm) * Math.min(1, dt * 6);
    } else {
      let v = 1;
      for (let i = 1; i <= 5; i++) if (vSon >= ESIK[i - 1]) v = i;
      this.vites = v;
      const alt = ESIK[v - 1], ust = ESIK[v];
      const oran = Math.min(1, Math.max(0, (vSon - alt) / Math.max(this.l4 ? 0.4 : 1, ust - alt)));
      const hedefRpm = 1400 + oran * 4600 + (gaz ? 450 : 0) + this.kayma * 600 + this.patinaj * 2600;
      this.rpm += (hedefRpm - this.rpm) * Math.min(1, dt * 9);
    }
    this.rpm = Math.min(7200, this.rpm);

    // 6) Teker teması ve süspansiyon (kasaba arabası: dört nokta + görsel yay; 4x4 kendi yaylarını kurar)
    const ivme = dt > 1e-4 ? (this.hiz - oncekiHiz) / dt : 0;
    const yanalIvme = this.hiz * yawHizi + this.yanalHiz * 0.8;
    this._suspansiyon(dt, ivme, yanalIvme, yuzey);
  }

  _suspansiyon(dt, ivme, yanalIvme, yuzey) {
    const k = 1 - Math.exp(-dt * 11);
    const gx = Math.sin(this.yon), gz = Math.cos(this.yon);
    const T = (u, w) => yuzey(this.x + gx * u + gz * w, this.z + gz * u - gx * w);
    const sOn = T(1.30, 0.80), sgOn = T(1.30, -0.80), sArka = T(-1.28, 0.80), sgArka = T(-1.28, -0.80);
    this.tekerY = [sOn, sgOn, sArka, sgArka];
    // çamurda tekerler biraz batar
    const bat = this.camurYog * 0.1;
    const hedefY = Math.max((sOn + sgOn + sArka + sgArka) / 4, yuzey(this.x, this.z)) - bat;
    this.y += (hedefY - this.y) * Math.min(1, k * 2);

    this.zeminEgim += (Math.atan2((sOn + sgOn - sArka - sgArka) / 2, 2.58) - this.zeminEgim) * k;
    this.zeminYatis += (Math.atan2((sOn + sArka - sgOn - sgArka) / 2, 1.60) - this.zeminYatis) * k;

    // Yaylı süspansiyon: hızlanmada burun hafif kalkar (+egim), frende öne çöker (-egim); virajda dışa yatar
    const hedefSuspEgim = Math.max(-0.055, Math.min(0.045, ivme * 0.0038));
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

// ---------- 4x4 arazi aracı ----------
// Dört teker ayrı ayrı: her tekerin yayı, sönümleyicisi ve tampon lastiği (bump stop) var. Gövde yüksekliği, eğimi ve yatışı
// tekerlerden gelen kuvvetlerle hesaplanır (kütle başına birimlerle): tümsekte sallanır, frende öne, gazda arkaya oturur,
// virajda dışa yatar, çukurda teker sarkar, tepede havalanır. Çamurda tekerler batar; toprakta pürüz tümsekleri hissedilir.
export const ARAZI = {
  max: 33.0, maxGeri: 7.0, torkTaban: 4.3, torkEk: 2.7,
  cekis: 11.0, fren: 15.0,
  camurMu: 0.33, camurDirenc: 0.78, kazmaCeza: 0.55,
  l4Max: 9.7, l4Tork: 2.4, l4Tutunma: 1.1,
  burun: 2.72, yariEn: 0.96, aks: 3.1, dikEsik: 0.78,
  // süspansiyon
  tekerler: [[0.80, 1.55], [-0.80, 1.55], [0.80, -1.55], [-0.80, -1.55]], // [sol(+)/sağ(-) x, ön(+)/arka(-) z]: SolÖn, SağÖn, SolArka, SağArka
  R: 0.40,          // teker yarıçapı
  sarkma: 0.16,     // tekerin dinlenme konumundan en fazla aşağı inişi
  sikisma: 0.13,    // en fazla yukarı sıkışma (sonra tampon lastiği)
  yay: 19.4,        // teker başına yay (1/s²; ~1,4 Hz gövde)
  sonum: 1.75,      // teker başına sönüm (1/s)
  tampon: 650,      // tampon lastiği sertliği
  Ip: 1.75, Ir: 0.42, hAgirlik: 0.62, // eğim/yatış eylemsizliği (m²) ve ağırlık merkezi yüksekliği
  batma: 0.12,      // tam çamurda batma (m)
};

export class AraziSurus extends Surus {
  constructor(zemin, dizin, bas, oz = {}) {
    super(zemin, dizin, bas, { ...ARAZI, ...oz });
  }

  sifirla() {
    super.sifirla();
    const o = this.oz;
    this.vy = 0; this.egimHiz = 0; this.yatisHiz = 0;
    this.darbe = 0; // tampon lastiğine vuruş şiddeti (ses için; kip okur ve sıfırlar)
    this.tk = o.tekerler.map(([wx, wz]) => ({ wx, wz, yt: o.R, c: 0, zY: 0, zYOnce: null, temas: true, bat: 0, camur: 0, tur: 'asfalt' }));
    // yerine otur: zemine göre eğim/yatış ve yükseklik, sonra yaylar dengeye gelsin
    const yuzey = (px, pz) => (this.zemin.yuzeyY ? this.zemin.yuzeyY(px, pz) : this.zemin.yolY(px, pz));
    const gx = Math.sin(this.yon), gz = Math.cos(this.yon);
    const zy = this.tk.map((t) => yuzey(this.x + gx * t.wz + gz * t.wx, this.z + gz * t.wz - gx * t.wx));
    this.y = (zy[0] + zy[1] + zy[2] + zy[3]) / 4;
    this.egim = Math.atan2((zy[0] + zy[1] - zy[2] - zy[3]) / 2, 2 * o.tekerler[0][1]);
    this.yatis = Math.atan2((zy[0] + zy[2] - zy[1] - zy[3]) / 2, 2 * o.tekerler[0][0]);
    for (let i = 0; i < 90; i++) this._suspansiyon(1 / 60, 0, 0, yuzey);
    this.vy = 0; this.egimHiz = 0; this.yatisHiz = 0; this.darbe = 0;
  }

  _suspansiyon(dt, ivme, yanalIvme, yuzey) {
    const o = this.oz, R = o.R, G = 9.81;
    const gx = Math.sin(this.yon), gz = Math.cos(this.yon);
    // zemin örnekleri (karede bir): yüzey + pürüz − çamur batması
    for (const t of this.tk) {
      const px = this.x + gx * t.wz + gz * t.wx, pz = this.z + gz * t.wz - gx * t.wx;
      const tur = this.zemin.zeminTuru?.(px, pz) ?? 'asfalt';
      let cam = this.zemin.camur?.(px, pz);
      if (cam === undefined || cam === null) cam = tur === 'camur' ? 1 : 0;
      cam = Math.max(0, Math.min(1, cam || 0));
      t.tur = tur; t.camur = cam;
      t.bat += (o.batma * cam * (1 + this.patinaj * 0.6) - t.bat) * Math.min(1, dt * 3); // yavaşça batar, çıkınca kalkar
      const yeni = yuzey(px, pz) + puruz(px, pz, (ZEMIN[tur] ?? ZEMIN.asfalt).puruz) - t.bat;
      t.zYOnce = t.zYOnce === null || Math.abs(yeni - t.zYOnce) > 3 ? yeni : t.zY;
      t.zY = yeni;
    }
    // ivme kaynaklı yük aktarımı (gazda arkaya oturur, frende öne çöker, virajda dışa yatar)
    const aBoy = Math.max(-14, Math.min(9, ivme)), aYan = Math.max(-12, Math.min(12, yanalIvme));
    const n = dt > 0.026 ? 5 : 4, h = dt / n;
    let enDarbe = 0;
    for (let s = 0; s < n; s++) {
      const oran = (s + 1) / n, se = Math.sin(this.egim), sy = Math.sin(this.yatis);
      let F = 0, tp = 0, tr = 0, temas = 0, minY = -Infinity;
      for (const t of this.tk) {
        const zY = t.zYOnce + (t.zY - t.zYOnce) * oran;
        const bag = this.y + t.wz * se + t.wx * sy; // tekerin gövdeye bağlandığı yerin (kök yüksekliği) dünya yüksekliği
        const ytGerek = zY + R - bag;             // tekerin yere değmesi için gövdeye göre gereken yükseklik
        const cOnce = t.c;
        if (ytGerek < R - o.sarkma) { // teker havada: sarkık
          t.yt = R - o.sarkma; t.c = ytGerek - R; t.temas = false;
        } else {
          t.c = ytGerek - R; t.temas = true; temas++;
          t.yt = Math.min(ytGerek, R + o.sikisma);
          const cHiz = (t.c - cOnce) / h;
          let f = o.yay * (t.c + G / 4 / o.yay) + o.sonum * cHiz;
          const asim = ytGerek - (R + o.sikisma);
          if (asim > 0) { f += o.tampon * asim + 18 * Math.max(0, cHiz); if (cHiz > 0.6) enDarbe = Math.max(enDarbe, cHiz); }
          f = Math.max(0, f);
          F += f; tp += f * t.wz; tr += f * t.wx;
        }
        // gövde zemine gömülmesin (tampon lastiğinin de ötesi: sert sınır)
        minY = Math.max(minY, zY + R - (R + o.sikisma + 0.06) - t.wz * se - t.wx * sy);
      }
      this.vy += (F - G) * h;
      this.y += this.vy * h;
      if (this.y < minY) { this.y = minY; if (this.vy < 0) { enDarbe = Math.max(enDarbe, -this.vy); this.vy *= -0.1; } }
      this.egimHiz += ((tp + aBoy * o.hAgirlik * (temas / 4)) / o.Ip) * h;
      this.yatisHiz += ((tr + aYan * o.hAgirlik * (temas / 4)) / o.Ir) * h;
      this.egimHiz *= Math.exp(-0.6 * h); this.yatisHiz *= Math.exp(-0.8 * h); // gövde iç sönümü (havada da yavaşça durulsun)
      this.egim = Math.max(-0.75, Math.min(0.75, this.egim + this.egimHiz * h));
      this.yatis = Math.max(-0.7, Math.min(0.7, this.yatis + this.yatisHiz * h));
      this.temas = temas / 4;
    }
    if (enDarbe > 1.2) this.darbe = Math.max(this.darbe, Math.min(1, (enDarbe - 1.2) / 3));
    this.tekerY = this.tk.map((t) => t.zY);
  }
}
