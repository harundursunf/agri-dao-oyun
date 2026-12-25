// Sürüş v4: güç sınırlı motor (düşük hızda tork, yüksek hızda güç; hava ve yuvarlanma direnci tepe hızda dengelenir),
// vites kutusu (araç tepe hızına göre ölçekli eşikler; vites geçişinde kısa çekiş boşluğu ve devir düşüşü, olay sesi),
// ABS'li fren (tutunma sınırında hafif titreşimli), tutunma sınırlı viraj (fazla direksiyonda önden kayma ve hız kaybı),
// ağırlık aktarımı (frende ön tutunma artar, gazda azalır; görsel süspansiyon), dönme eylemsizliği (ağır araç geç döner),
// el freniyle kontrollü arka kayma, hıza göre direksiyon. Zemin türü (zemin.zeminTuru / zemin.camur): tutunma, direnç,
// çekiş sınırı ve patinaj. AraziSurus (4x4): dört teker ayrı yaylı süspansiyon, 4H/4L, çamur batması. DOM yok.
// Lambalar ve ses için durum: stop (fren yapılıyor), geriVites, abs, vitesOlay (+1 büyüt, −1 küçült; okuyan sıfırlar), onKayma.

// Çarpışma olayı (kivilcim.js dinler): bina ya da engel teması sürdükçe her karede (surus, x, z, sonDarbe, |hız|)
export const carpmaOlay = { dinleyici: null };

const VITES_ESIK = [0, 7.5, 13.5, 19.5, 25.0, 32.0]; // m/s (1..5. vitesler)

// Zemin türüne göre tutunma (1 = kuru asfalt), yuvarlanma direnci (m/s²) ve pürüz (4x4 süspansiyonu için tümsek genliği, m)
export const ZEMIN = {
  asfalt:    { mu: 1.0,  direnc: 0,    puruz: 0 },
  stabilize: { mu: 0.8,  direnc: 0.28, puruz: 0.045 },
  toprak:    { mu: 0.72, direnc: 0.42, puruz: 0.065 },
  cayir:     { mu: 0.6,  direnc: 0.7,  puruz: 0.05 },
  kaya:      { mu: 0.82, direnc: 0.5,  puruz: 0.11 },
  camur:     { mu: 0.62, direnc: 0.45, puruz: 0.07 }, // taban; çamurun kendisi ayrıca (yoğunluk 0..1, oz.camurMu / camurDirenc)
  buz:       { mu: 0.24, direnc: 0.02, puruz: 0.01 }, // donmuş dere/gölet (kışın): fren ve viraj neredeyse yok, kalkışta patinaj
};

// Kasaba arabası: önden çekişli eski tip sedan (~1.080 kg, ~55 kW): 0-50 ~4,5 sn, 0-80 ~10 sn, tepe ~106 km/sa
const ARABA = {
  max: 29.5, maxGeri: 8.0,
  guc: 56,           // W/kg: yüksek hızda ivme = güç / hız
  ilkIvme: 4.3,      // m/s²: düşük hızda (1. vites) en çok ivme
  yuvarlanma: 0.13,  // m/s²: lastik yuvarlanma direnci
  cekis: 10.0,       // çekiş sınırı (m/s², kuru asfaltta): motor bunu aşarsa teker patinaj yapar
  fren: 10.6,        // m/s²: kuru asfaltta ABS'li en çok yavaşlama (~1,08 g)
  tutunmaG: 0.9,     // yanal tutunma (g, kuru asfalt): viraj sınırı
  agirlik: 1080,     // kg: dönme eylemsizliği, direksiyon ve yay hızı
  vitesGecis: 0.22,  // sn: vites büyütürken çekiş boşluğu
  yatisKat: 1, egimKat: 1, // görsel süspansiyon yatış / eğim çarpanı (yüksek gövde daha çok yatar)
  donus: 1,          // direksiyon açısı çarpanı
  camurMu: 0.17,     // tam çamurda tutunma
  camurDirenc: 1.0,  // çamur direnci çarpanı (ince lastik batar)
  kazmaCeza: 0.5,    // patinajda çamuru kazıyıp tutunmayı kaybetme
  burun: 2.15, yariEn: 0.78, aks: 2.6, dikEsik: 0.58,
};

// Garajdaki aracın sürüş ayarından (araclar-modeller.js surusAyar) Surus.oz alanları: güç, ilk ivme, fren, tutunma, ağırlık…
export function surusAyarindan(a = {}, tur = '') {
  const agirlik = a.agirlik ?? 1080, ivme = a.ivme ?? 8.6, aks = a.aks ?? 2.6;
  const agir = agirlik > 1600, traktor = tur === 'traktor';
  return {
    max: a.maxHiz ?? 29.5,
    guc: Math.max(18, 56 * (ivme / 8.6) * (agir ? 0.82 : 1)),
    ilkIvme: Math.max(1.8, ivme * 0.5 * (traktor ? 1.05 : 1)),
    fren: Math.max(6.5, (a.fren ?? 16.5) * 0.64),
    tutunmaG: traktor ? 0.55 : tur === 'minibus' || tur === 'panelvan' ? 0.74 : tur === 'kamyonet' ? 0.8 : 0.9 * (a.donus ? 0.92 + 0.08 * a.donus : 1),
    agirlik, aks, burun: a.burun ?? aks / 2 + 0.85,
    yariEn: a.yariEn ?? (tur === 'minibus' || tur === 'panelvan' ? 0.98 : traktor ? 0.95 : tur === 'kamyonet' ? 0.88 : 0.8), // motosiklet: dar
    vitesGecis: traktor ? 0.45 : agir ? 0.34 : 0.22,
    yatisKat: tur === 'minibus' || tur === 'panelvan' ? 1.55 : tur === 'kamyonet' ? 1.25 : traktor ? 0.7 : 1,
    egimKat: agir ? 1.2 : 1,
    donus: a.donus ?? 1,
  };
}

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
      yawHiz: 0,       // dönme hızı (rad/s; eylemsizlikli)
      gecis: 0,        // vites geçişi süresi (sn; çekiş boşluğu)
      vitesNo: 1, vitesOlay: 0,
      stop: false, geriVites: false, abs: false, onKayma: 0, ivmeSon: 0,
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
    // hava (hava.js → zemin.hava): ıslak zeminde tutunma biraz, karda çok düşer; yağmurda toprak ve çayır çamurlaşır
    const H = Z.hava;
    if (H && (H.islaklik > 0.02 || H.kar > 0.02)) {
      if (tur !== 'asfalt' && tur !== 'stabilize' && tur !== 'camur') camur = Math.max(camur, H.islaklik * (tur === 'toprak' ? 0.16 : 0.22)); // sıkışmış yol yüzeyi yalnız kayganlaşır (0,55 iken araba 10 km/sa'i geçemiyordu); batıran çamur zemin.camur'dadır
      this.camurYog = camur;
    }
    this.mu = T.mu + (this.oz.camurMu - T.mu) * camur;
    if (H) this.mu *= (1 - 0.18 * (H.islaklik || 0)) * (tur === 'buz' ? 1 : 1 - (this.oz.karKayip ?? 0.45) * (H.kar || 0)); // karKayip: karda tutunma kaybı (4x4 çamur lastiği: daha az); buz zaten kaygan
    return T;
  }

  // vites ve en yüksek hız (4x4 düşük viteste kısa oranlar); vites eşikleri aracın tepe hızına göre ölçekli
  _oranlar() {
    const o = this.oz;
    if (this.l4 && o.l4Max) return { MAX: o.l4Max, tork: o.l4Tork ?? 2.3, esik: VITES_ESIK.map((v) => (v * o.l4Max) / 32) };
    const k = o.max / 29.5;
    return { MAX: o.max, tork: 1, esik: k === 1 ? VITES_ESIK : VITES_ESIK.map((v) => v * k) };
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
    if (gaz) this.yakit = Math.max(0, this.yakit - (0.0225 + Math.abs(this.hiz) * 0.00125) * dt); // dolu depo hıza göre 56–86 km: komşu ilçeye gidiş dönüş (hikaye.js aynı ölçüyü kullanır)
    this.gazOrani += ((gaz ? 1 : 0) - this.gazOrani) * Math.min(1, dt * 8);

    // çekiş sınırı: tutunma × lastik; patinajda çamuru kazıyan teker daha da tutunamaz (4L kontrollü döner: ceza az)
    const kazma = o.kazmaCeza * (this.l4 ? 0.25 : 1) * this.patinaj * camur;
    const cekisSiniri = o.cekis * mu * (this.l4 ? (o.l4Tutunma ?? 1) : 1) * (1 - kazma) * temas;
    // fren: tutunma sınırı (ABS); istenen fren sınırı aşınca ABS devrede: yavaşlama hafif titreşir, direksiyon tutar
    const frenTutunma = 10.9 * mu * temas + 0.3, frenSiniri0 = Math.min(o.fren, frenTutunma);
    this.abs = !!g.fren && this.hiz > 2 && o.fren > frenTutunma - 0.2;
    this._absFaz = (this._absFaz ?? 0) + dt * 14;
    const frenSiniri = frenSiniri0 * (this.abs ? 0.93 + 0.07 * Math.sin(this._absFaz * Math.PI * 2) : 1);

    // 1) Motor (güç sınırlı), vites geçişinde çekiş boşluğu, motor freni ve fren→geri geçişte kısa bekleme
    let a = 0, patHedef = 0;
    this.gecis = Math.max(0, this.gecis - dt);
    if (gaz) {
      this.geriBekleme = 0;
      if (this.hiz < -0.4) {
        a += frenSiniri; // geri giderken ileri gaz: güçlü frenleme
      } else {
        // düşük hızda vites torku (ilkIvme), yüksek hızda güç sınırı (güç / hız); tepe hızda devir sınırlayıcı
        const v = Math.max(0, this.hiz), guc = o.guc ?? 56, ilk = o.ilkIvme ?? 4.3;
        let aMotor = Math.min(ilk * torkCarpan, (guc * (this.l4 ? 1.15 : 1)) / Math.max(v, 2.5));
        aMotor *= Math.max(0, Math.min(1, (MAX - v) / (MAX * 0.06)));
        if (this.gecis > 0) aMotor *= 0.12;
        aMotor *= 0.35 + 0.65 * this.gazOrani; // pedal yumuşak basılır (ani sarsıntı yok)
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

    // Motor freni + yuvarlanma/hava direnci + el freni (yalnız arka tekerler) + zemin direnci (toprak, çayır) + çamur (hızla artan)
    // hava direnci katsayısı tepe hızda güçle dengelenecek biçimde (araç değişince kendiliğinden)
    const hava = Math.max(0.0006, (((o.guc ?? 56) / Math.max(5, o.max)) * 0.98 - (o.yuvarlanma ?? 0.13)) / (o.max * o.max));
    const vA = Math.abs(this.hiz);
    let motorFreni = bos ? (vA < 0.9 ? 6.5 : (0.55 + 0.018 * vA) * (this.l4 ? 2.6 : 1) * (this.vitesNo <= 2 ? 1.5 : 1)) : 0.12;
    // derin kar (yol dışı): tekerler karı yarar, hızla artan direnç (4x4 kar tarlasında ~70 km/sa'i geçemez); köy yolunda az
    const karDirenc = (o.karDirenc ?? 0) * (Z.hava?.kar ?? 0) * (this.zeminTur === 'cayir' || this.zeminTur === 'kaya' ? 1 : this.zeminTur === 'toprak' || this.zeminTur === 'stabilize' ? 0.25 : 0) * (1 + 0.035 * vA);
    const zeminDirenc = (T.direnc + karDirenc) * (1 - camur) + o.camurDirenc * camur * (1.25 + 0.9 * vA);
    // 4L kontrollü iniş: pedallara basılmadan yokuş aşağı inerken kısa vites aracı ~7 km/sa'te tutar (hız aşınca motor freni
    // artar, altındaysa azalır: araç durmaz, sürünerek iner); tutabileceği kuvvet zeminin tutunmasıyla sınırlı: buzda kayar
    if (bos && this.l4 && o.l4Inis && vA >= 0.9 && this.hiz * tan < 0) {
      const diger = (o.yuvarlanma ?? 0.13) + hava * this.hiz * this.hiz + zeminDirenc;
      motorFreni = Math.min(Math.max(0, 9.81 * Math.abs(tan) * 0.85 + (vA - o.l4Inis) * 3.2 - diger), 8.6 * mu * temas);
    }
    const surt = motorFreni + (o.yuvarlanma ?? 0.13) + hava * this.hiz * this.hiz + (elFreni ? Math.min(5.2, 4.8 * mu + 0.4) : 0) + zeminDirenc;
    this.hiz = Math.sign(this.hiz) * Math.max(0, Math.abs(this.hiz) - surt * dt);
    this.hiz = Math.min(MAX, Math.max(-MAX_GERI, this.hiz));

    // 2) Hıza göre direksiyon ve kendiliğinden toplanma
    // dokunmatik direksiyon simidi ara değer verir (−1…1, + sola); yoksa klavye tam sağ/sol
    const direksiyonGirdi = g.direksiyon ? Math.max(-1, Math.min(1, g.direksiyon)) : (g.sol ? 1 : 0) - (g.sag ? 1 : 0);
    // en büyük teker açısı hızla daralır; ağır araçta direksiyon daha yavaş döner, bırakınca hızla toplanır
    const agirlikOran = Math.max(0.55, Math.min(1.15, 1250 / (o.agirlik ?? 1080)));
    // hızlandıkça açı, tutunmanın taşıyabildiği dönüşün biraz üstüyle sınırlanır (tam basışta hafif önden kayma hissi);
    // el freninde tam açı (arka kaydırarak dönüş)
    const v2 = Math.max(1, this.hiz * this.hiz), gripAci = Math.atan((9.81 * (o.tutunmaG ?? 0.9) * Math.min(1.05, this.mu) * o.aks) / v2) * 1.2;
    const geoAci = (0.56 * (o.donus ?? 1)) / (1 + Math.abs(this.hiz) / (o.dirDaralma ?? 12.5)); // dirDaralma: açının hızla daralma ölçeği (m/s)
    const maxAci = g.elFreni ? geoAci : Math.min(geoAci, Math.max(0.045, gripAci));
    const hedefDir = direksiyonGirdi * maxAci;
    const donmeHizi = (g.direksiyon ? 4.2 : 2.6 - Math.min(1.1, Math.abs(this.hiz) * 0.045)) * agirlikOran;
    const toplamaHizi = direksiyonGirdi === 0 ? (3.0 + Math.abs(this.hiz) * 0.2) * agirlikOran : donmeHizi;
    this.dir += Math.max(-toplamaHizi * dt, Math.min(toplamaHizi * dt, hedefDir - this.dir));

    // 3) Dönüş, yüksek hızda hafif savrulma ve el freniyle kayma (yanal hız + sönüm)
    //    Kaygan zeminde (çamur, çayır) ön tekerler tam kavramaz (az döner) ve gövde yana kayar.
    const vAbs = Math.abs(this.hiz);
    const temelDonus = (this.hiz * Math.tan(this.dir)) / o.aks; // tekerlerin gösterdiği dönüş (kinematik)
    // tutunma sınırı: yanal ivme ≤ tutunma·g; frende ön tekerlere yük biner (daha iyi döner), gazda kalkar
    const aktarim = Math.max(-0.14, Math.min(0.16, -this.ivmeSon * 0.022));
    const yanalSinir = 9.81 * (o.tutunmaG ?? 0.9) * Math.min(1.05, mu) * (0.25 + 0.75 * temas) * (1 + aktarim);
    const yawSinir = yanalSinir / Math.max(vAbs, 1.2);
    const elFrenKay = elFreni && vAbs > 3.5;
    let hedefYaw;
    if (elFrenKay) hedefYaw = Math.max(-yawSinir * 2.3, Math.min(yawSinir * 2.3, temelDonus * 1.6)); // arka kayar: araç döner
    else hedefYaw = Math.max(-yawSinir, Math.min(yawSinir, temelDonus));
    const asim = Math.max(0, Math.abs(temelDonus) - yawSinir); // fazla direksiyon: önden kayma
    this.onKayma += ((elFrenKay ? 0 : Math.min(1, (asim * vAbs) / 6)) - this.onKayma) * Math.min(1, dt * 8);
    // dönme eylemsizliği: ağır araç dönüşe geç girer, geç çıkar
    const yawTepki = (elFrenKay ? 5.5 : 9) * agirlikOran * (0.4 + 0.6 * Math.min(1, mu));
    this.yawHiz += (hedefYaw - this.yawHiz) * Math.min(1, dt * yawTepki);
    const yawHizi = this.yawHiz;
    this.yon += yawHizi * dt;
    // önden kaymada lastik sürtünmesi hızı yer
    if (this.onKayma > 0.02) this.hiz -= Math.sign(this.hiz) * Math.min(vAbs, this.onKayma * 2.6 * dt);

    // Yanal savrulma kuvveti ve lastik tutunma sönümü
    const merkezKac = this.hiz * yawHizi * (elFreni ? 0.55 : vAbs > 15 ? 0.2 : 0.1) * (1 + (1 - Math.min(1, mu)) * 1.4);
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
      Math.max(0, (Math.abs(this.yanalHiz) - 1.2) / 5.0) + (elFreni && vAbs > 4.5 ? 0.45 : 0) + this.onKayma * 0.55 + (this.abs ? 0.12 : 0),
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
      if (carpmaOlay.dinleyici && Math.abs(this.hiz) > 2.2) { // kıvılcım: vuran ön köşe (yalnız biri değiyorsa), yoksa burun
        const ic = (px, pz) => this.dizin.icinde(px, pz) || (Z.engelMi ? Z.engelMi(px, pz) : false);
        const sol = ic(solOnX, solOnZ), sag = ic(sagOnX, sagOnZ), tek = sol !== sag;
        carpmaOlay.dinleyici(this, tek ? (sol ? solOnX : sagOnX) : burunX, tek ? (sol ? solOnZ : sagOnZ) : burunZ, this.sonDarbe, Math.abs(this.hiz));
      }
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
      // vites seçimi (geri kalma payı: küçültme eşiğin 1,2 m/s altında, gaz yoksa erken büyütme)
      let v = 1;
      for (let i = 1; i <= 5; i++) if (vSon >= ESIK[i - 1]) v = i;
      const once = typeof this.vites === 'number' ? this.vites : v;
      if (v < once && vSon > ESIK[once - 1] - 1.2) v = once;
      if (v !== once && typeof this.vites === 'number') {
        this.vitesOlay = v > once ? 1 : -1;
        if (v > once && gaz) this.gecis = o.vitesGecis ?? 0.22; // büyütme: kısa çekiş boşluğu
      }
      this.vites = v; this.vitesNo = v;
      const alt = ESIK[v - 1], ust = ESIK[v];
      const oran = Math.min(1, Math.max(0, (vSon - alt) / Math.max(this.l4 ? 0.4 : 1, ust - alt)));
      let hedefRpm = 1250 + oran * 4700 + (gaz ? 380 : 0) + this.kayma * 600 + this.patinaj * 2600;
      if (this.gecis > 0) hedefRpm -= 900 * (this.gecis / (o.vitesGecis ?? 0.22)); // geçişte devir düşer, sonra yeni vitese oturur
      this.rpm += (hedefRpm - this.rpm) * Math.min(1, dt * (this.gecis > 0 ? 14 : 9));
    }
    this.rpm = Math.min(7200, this.rpm);
    // lambalar: fren yapılıyorsa stop, geri gidiyorsa geri vites lambası
    this.geriVites = this.vites === 'R' || (fren && this.hiz < -0.05);
    this.stop = (fren && !this.geriVites) || (gaz && this.hiz < -0.4);

    // 6) Teker teması ve süspansiyon (kasaba arabası: dört nokta + görsel yay; 4x4 kendi yaylarını kurar)
    const ivme = dt > 1e-4 ? (this.hiz - oncekiHiz) / dt : 0;
    this.ivmeSon += (Math.max(-15, Math.min(10, ivme)) - this.ivmeSon) * Math.min(1, dt * 10);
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
    const o = this.oz, ek = o.egimKat ?? 1, yk = o.yatisKat ?? 1;
    const hedefSuspEgim = Math.max(-0.06 * ek, Math.min(0.05 * ek, ivme * 0.0042 * ek));
    const hedefSuspYatis = Math.max(-0.085 * yk, Math.min(0.085 * yk, -yanalIvme * 0.0088 * yk));

    // Sönümlü yay integrasyonu (ağır araç daha yumuşak ve yavaş salınır)
    const yay = 42 * Math.sqrt(Math.max(0.4, Math.min(1.3, 1250 / (o.agirlik ?? 1080)))), sonum = 9.5 * Math.sqrt(yay / 42);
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
  guc: 62, ilkIvme: 4.0, agirlik: 2100, tutunmaG: 0.9, vitesGecis: 0.3, yatisKat: 1.2,
  donus: 1.1, dirDaralma: 20, karKayip: 0.3, // tam kırınca daha dar döner (35°, hızla yavaş daralır); çamur lastiği karda daha iyi tutar
  karDirenc: 0.9,   // derin karda (yol dışı) yuvarlanma direnci (m/s², hızla artar)
  cekis: 11.0, fren: 9.8,
  camurMu: 0.33, camurDirenc: 0.78, kazmaCeza: 0.55,
  l4Max: 9.7, l4Tork: 2.4, l4Tutunma: 1.1, l4Inis: 1.9, // l4Inis: 4L'de pedalsız inişte tutulan hız (m/s, ~7 km/sa)
  burun: 2.72, yariEn: 0.96, aks: 3.1, dikEsik: 0.78,
  // süspansiyon
  tekerler: [[0.80, 1.55], [-0.80, 1.55], [0.80, -1.55], [-0.80, -1.55]], // [sol(+)/sağ(-) x, ön(+)/arka(-) z]: SolÖn, SağÖn, SolArka, SağArka
  R: 0.40,          // teker yarıçapı
  sarkma: 0.16,     // tekerin dinlenme konumundan en fazla aşağı inişi
  sikisma: 0.13,    // en fazla yukarı sıkışma (sonra tampon lastiği)
  yay: 19.4,        // teker başına yay (1/s²; ~1,4 Hz gövde)
  sonum: 2.1,       // teker başına sönüm (1/s; sönüm oranı ~0,48)
  sonumSinir: 3.4,  // amortisör kuvveti sınırı (m/s², teker başına): hızlı vuruşta valf açılır (kuvvet hızla sınırsız büyümez)
  tampon: 420,      // tampon lastiği sertliği (yumuşak, sönümlü: vurunca fırlatmaz)
  viraj: 7.5,       // viraj demiri (1/s²): aynı dingildeki iki tekerin sıkışma farkına karşı koyar (yatış azalır)
  lastikSure: 0.03, // lastik + yaysız kütle süzgeci (sn): yüksek hızda küçük tümsekler tekere olduğu gibi geçmez
  basEsik: 0.2,     // keskin basamak eşiği (m): bundan yüksek dik kenar (kaldırımın dış kenarı, yol kenarı, set) çarpma sayılır
  basCikis: 1.5,    // basamağa çarpan tekerin üstüne tırmanma hızı (m/s; hızla biraz artar): gövde yukarı fırlamaz
  Ip: 1.75, Ir: 0.42, hAgirlik: 0.62, // eğim/yatış eylemsizliği (m²) ve ağırlık merkezi yüksekliği
  batma: 0.12,      // tam çamurda batma (m)
};

// Ezilen kar/çamur katmanı (ezilen-zemin.js) ile ortak ölçüler: tekerin bastığı yüzey çamurda zemin + çamur katmanı;
// batma bu katmanın içinde kalır (teker görünen zeminin altına inmez). Karda teker zemine (karın altına) basar.
export const KAR_KATMAN = 0.22; // taze kar kalınlığı (m)
export function camurDerinlik(c) { if (!(c > 0.2)) return 0; const t = Math.min(1, (c - 0.2) / 0.5); return 0.2 * t * t * (3 - 2 * t); } // NaN/undefined → 0

export class AraziSurus extends Surus {
  constructor(zemin, dizin, bas, oz = {}) {
    super(zemin, dizin, bas, { ...ARAZI, ...oz });
  }

  sifirla() {
    super.sifirla();
    const o = this.oz;
    this.vy = 0; this.egimHiz = 0; this.yatisHiz = 0;
    this.darbe = 0; // tampon lastiğine vuruş şiddeti (ses için; kip okur ve sıfırlar)
    this.tk = o.tekerler.map(([wx, wz]) => ({ wx, wz, yt: o.R, c: 0, zY: 0, zYOnce: null, zSuz: null, temas: true, bat: 0, camur: 0, tur: 'asfalt', px: null, pz: 0, yHam: 0, bas: 0 }));
    this.havaSure = 0; // dört teker de havadayken geçen süre (sn)
    // yerine otur: zemine göre eğim/yatış ve yükseklik, sonra yaylar dengeye gelsin
    const yuzey = (px, pz) => (this.zemin.yuzeyY ? this.zemin.yuzeyY(px, pz) : this.zemin.yolY(px, pz));
    const gx = Math.sin(this.yon), gz = Math.cos(this.yon);
    const zy = this.tk.map((t) => { const px = this.x + gx * t.wz + gz * t.wx, pz = this.z + gz * t.wz - gx * t.wx; return yuzey(px, pz) + camurDerinlik(this.zemin.camur?.(px, pz) ?? 0); }); // çamur katmanının üstüne (yaylar fırlatmasın)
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
      const dm = camurDerinlik(cam); // çamur katmanı: teker onun içine batar, altındaki zemine inmez
      t.bat += (Math.min(dm, o.batma * cam * (1 + this.patinaj * 0.6)) - t.bat) * Math.min(1, dt * 3); // yavaşça batar, çıkınca kalkar
      // Keskin basamak (kasabada kaldırımın dış kenarı ~0,6 m, yol kenarı ~0,4 m: yükseklik bir anda değişir). Teker bunu
      // olduğu gibi görürse yay ve tampon lastiği bir karede yarım metre sıkışmış sayılır, gövde metrelerce havaya fırlar
      // (40 km/sa'te 0,6 m'lik kenarda 2,3 m, 70 km/sa'te 7 m ölçüldü). Gerçekte bu bir çarpmadır: araç hız keser, teker
      // kenara tırmanır. Kare içindeki yükselişin basamak mı yokuş mu olduğu ikiye bölerek aranır (yalnız yükseliş büyükse:
      // dört ek örnek); basamaksa fazlası tekere zamanla verilir (bas: tekerin henüz tırmanmadığı pay) ve araç hız keser.
      // 0,2 m'den alçak kenarlar (bordür 0,15 m) eskisi gibi: yay karşılar.
      const yHam = yuzey(px, pz);
      if (t.px !== null && o.basEsik > 0) {
        const artis = yHam - t.yHam, yol = Math.hypot(px - t.px, pz - t.pz);
        if (artis > o.basEsik && artis < 3 && yol < 2.5 && yol > 1e-5) {
          let ax = t.px, az = t.pz, ay = t.yHam, bx = px, bz = pz, by = yHam;
          for (let i = 0; i < 4; i++) {
            const mx = (ax + bx) / 2, mz = (az + bz) / 2, my = yuzey(mx, mz);
            if (by - my >= my - ay) { ax = mx; az = mz; ay = my; } else { bx = mx; bz = mz; by = my; }
          }
          // havadaysa: teker kenarın üstünden geçtiyse çarpma yok; altında kaldıysa yalnız altta kalan pay
          const alt = t.temas ? ay : Math.max(ay, this.y + t.wz * Math.sin(this.egim) + t.wx * Math.sin(this.yatis) - o.sarkma);
          const bas = by - alt;
          if (bas > o.basEsik) {
            t.bas += bas - 0.1; // ilk 10 cm'yi yay hemen karşılar (bordür gibi), kalanına tırmanır
            const v = Math.hypot(this.hiz, this.yanalHiz);
            const sert = Math.min(0.7, ((bas - 0.18) / 0.5) ** 2) * Math.min(1, v / 6); // 0,3 m: hafif, 0,6 m: duvara çarpar gibi
            this.hiz *= 1 - 0.5 * sert; this.yanalHiz *= 1 - 0.5 * sert; // teker başına (ön iki teker birlikte vurur)
            if (sert * v > 0.5) { this.darbe = Math.max(this.darbe, Math.min(1, 0.35 + sert)); this.sonDarbe = Math.max(this.sonDarbe, Math.min(3, sert * v / 3)); }
          }
        }
      }
      t.px = px; t.pz = pz; t.yHam = yHam;
      if (t.bas > 0) t.bas = Math.max(0, t.bas - (o.basCikis + 0.04 * Math.abs(this.hiz)) * dt);
      const ham = yHam - t.bas + puruz(px, pz, (ZEMIN[tur] ?? ZEMIN.asfalt).puruz) + dm - t.bat;
      // lastik ve yaysız kütle alçak geçiren süzgeç gibi davranır: yavaşken zemini olduğu gibi izler, hızlıyken küçük (kısa)
      // tümseklerin üstünden geçer. Bu olmadan yüksek hızda pürüz amortisörü hep sıkışma yönünde zorluyor (yer tekeri
      // aşağı çekemez), gövde yukarı pompalanıp havalanıyordu.
      const yeni = t.zSuz === null || Math.abs(ham - t.zSuz) > 3 || !(o.lastikSure > 0) ? ham : t.zSuz + (ham - t.zSuz) * (1 - Math.exp(-dt / o.lastikSure));
      t.zSuz = yeni;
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
      for (let ti = 0; ti < 4; ti++) {
        const t = this.tk[ti], es = this.tk[ti ^ 1]; // es: aynı dingildeki öteki teker (viraj demiri)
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
          const fSonum = Math.max(-(o.sonumSinir ?? 99), Math.min(o.sonumSinir ?? 99, o.sonum * cHiz));
          let f = o.yay * (t.c + G / 4 / o.yay) + fSonum;
          if (o.viraj && es.temas) f += o.viraj * (t.c - es.c); // viraj demiri: çok sıkışan tekerde ek kuvvet, ötekinde azalır
          const asim = ytGerek - (R + o.sikisma);
          if (asim > 0) { f += o.tampon * asim + 30 * Math.max(0, cHiz); if (cHiz > 0.6) enDarbe = Math.max(enDarbe, cHiz); }
          f = Math.max(0, f);
          F += f; tp += f * t.wz; tr += f * t.wx;
        }
        // gövde zemine gömülmesin (tampon lastiğinin de ötesi: sert sınır)
        minY = Math.max(minY, zY + R - (R + o.sikisma + 0.06) - t.wz * se - t.wx * sy);
      }
      // uzun uçuşta (0,2 sn'den sonra) gövde biraz daha hızlı iner: yamaç sırtından atlayınca metrelerce yükselip saniyelerce
      // havada kalmaz (kaba arazi ağının keskin sırtları gerçekte bu kadar fırlatmaz)
      const gK = 1 + 0.5 * Math.min(1, Math.max(0, (this.havaSure - 0.2) / 0.5));
      this.vy += (F - G * gK) * h;
      this.y += this.vy * h;
      if (this.y < minY) { this.y = minY; if (this.vy < 0) { enDarbe = Math.max(enDarbe, -this.vy); this.vy *= -0.1; } }
      this.egimHiz += ((tp + aBoy * o.hAgirlik * (temas / 4)) / o.Ip) * h;
      this.yatisHiz += ((tr + aYan * o.hAgirlik * (temas / 4)) / o.Ir) * h;
      this.egimHiz *= Math.exp(-0.6 * h); this.yatisHiz *= Math.exp(-0.8 * h); // gövde iç sönümü (havada da yavaşça durulsun)
      // havadayken (ya da tek tekerle) gövde savrulmaya devam etmesin: dönme hızla sönümlenir ve gövde düze doğru toplanır
      // (uçuş kısa; yan yatmış ya da burnu dikilmiş inmez, tekerlerine iner). Yerdeyken etkisi yok.
      if (temas <= 1) {
        const kH = temas === 0 ? 1 : 0.5;
        this.egimHiz += (-this.egim * 9 - this.egimHiz * 5) * kH * h;
        this.yatisHiz += (-this.yatis * 14 - this.yatisHiz * 7) * kH * h;
      }
      this.egim = Math.max(-0.75, Math.min(0.75, this.egim + this.egimHiz * h));
      this.yatis = Math.max(-0.7, Math.min(0.7, this.yatis + this.yatisHiz * h));
      this.temas = temas / 4;
    }
    this.havaSure = this.temas === 0 ? this.havaSure + dt : 0;
    if (enDarbe > 1.2) this.darbe = Math.max(this.darbe, Math.min(1, (enDarbe - 1.2) / 3));
    this.tekerY = this.tk.map((t) => t.zY);
  }
}
