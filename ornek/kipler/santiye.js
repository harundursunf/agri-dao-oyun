// Şantiye iş makinesi kipi (Görev W): paletli kepçe, paletli dozer ve 3 dingilli damperli kamyon.
// - Kepçede sağ tık sürükleme (bom/kabin, Shift+sağ tık = arm) + fare tekerleği (kova) + klavye
// - Canlı şantiye göstergesi (#santiyeHud): kovadaki m³, kamyon kasa doluluk %, taşınan toplam m³ ve ₺, anlık adım yardımı
// - KaziAlani ile yönlü palet/lastik izi (kazi.iz(..., fx, fz, 'palet'|'lastik')), kazma/itme/dökme, çamur & toz parçacıkları
import { KaziAlani } from '../kazi.js';
import { kepceOlustur, dozerOlustur, kamyonOlustur, santiyeDonatiKur, camurTozuOlustur, SANTIYE_MERKEZ } from '../santiye.js';

const KAMERALAR = [
  { geri: 11.5, yuk: 5.0, bakYuk: 2.0 },
  { geri: 18.0, yuk: 8.5, bakYuk: 2.2 },
];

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

  const donati = santiyeDonatiKur(merkez, { y: zeminY }, maxAniso);
  santiyeGrup.add(donati.grup);

  const camur = camurTozuOlustur(160);
  santiyeGrup.add(camur.points);

  const kepceM = kepceOlustur();
  const dozerM = dozerOlustur();
  const kamyonM = kamyonOlustur();

  const makineler = {
    kepce:  { id: 'kepce',  ad: 'Paletli Kepçe',   model: kepceM,  x: merkez.x - 6,   z: merkez.z - 4,   yon: 0.7,  hiz: 0, dir: 0, kovaYuk: 0, maxYuk: 3.5 },
    dozer:  { id: 'dozer',  ad: 'Dozer',           model: dozerM,  x: merkez.x + 12,  z: merkez.z - 8,   yon: 1.4,  hiz: 0, dir: 0, bicakToprak: 0 },
    kamyon: { id: 'kamyon', ad: 'Damperli Kamyon', model: kamyonM, x: merkez.x - 0.8, z: merkez.z - 1.2, yon: 1.1,  hiz: 0, dir: 0, yuk: 0, maxYuk: 14, damperAcik: false, dokulenAlan: 0 },
  };

  for (const m of Object.values(makineler)) {
    m.y = zeminY(m.x, m.z);
    m.model.grup.position.set(m.x, m.y, m.z);
    m.model.grup.rotation.y = m.yon;
    santiyeGrup.add(m.model.grup);

    etkilesim.ekle({
      id: `santiye-bin-${m.id}`,
      x: () => m.x,
      z: () => m.z,
      r: 5.5,
      yazi: `F · ${m.ad} kullan`,
      kosul: (c) => c.kip.aktifAd === 'yaya',
      eylem: (c) => c.kip.gec('santiye', { makine: m }),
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
  const tmpV = new THREE.Vector3(), tmpV2 = new THREE.Vector3();

  const hudEl = typeof document !== 'undefined' ? document.getElementById('santiyeHud') : null;
  function hudGuncelle() {
    if (!hudEl) return;
    if (!aktif) { hudEl.style.display = 'none'; return; }
    hudEl.style.display = 'flex';
    const kp = makineler.kepce, km = makineler.kamyon;
    const kovaYuzde = Math.round((kp.kovaYuk / kp.maxYuk) * 100);
    const kasaYuzde = Math.round((km.yuk / km.maxYuk) * 100);
    let yardim = '';
    if (aktif.id === 'kepce') {
      if (km.yuk >= km.maxYuk - 0.15) yardim = 'Kamyon doldu! F ile in → Kamyona bin → Döküm alanına götür';
      else if (kp.kovaYuk < 0.25) yardim = 'Kovayı yere indir (I/K veya sağ tık ↓) → otomatik kazar';
      else if (kasaUstunde) yardim = 'Kamyon kasası üstündesin! M veya fare tekerleğiyle dök';
      else yardim = 'Kabini yeşil halkalı kamyon kasasına çevir (J/L veya sağ tık)';
    } else if (aktif.id === 'dozer') {
      yardim = makineler.dozer.model.bicakYuk < 0.15
        ? 'Bıçak zeminde · İleri sürerek toprağı it ve tesviye et'
        : 'G ile bıçağı zemine indir (R kaldırır)';
    } else {
      const dMes = Math.round(Math.hypot(km.x - donati.dokumAlani.x, km.z - donati.dokumAlani.z));
      if (km.yuk < 0.3) yardim = 'Kasa boş · Yeşil yanaşma halkasına park edip kepçeyle doldur';
      else if (dMes < donati.dokumAlani.r + 3) yardim = 'Döküm alanındasın! B ile damperi kaldırıp toprağı dök';
      else yardim = `Döküm alanına sür (${dMes} m · sarı konili alan)`;
    }
    hudEl.innerHTML =
      `<div class="shSatir"><span>Kova <b>${kp.kovaYuk.toFixed(1)}/${kp.maxYuk} m³</b></span>` +
      `<div class="shBar"><i style="width:${kovaYuzde}%"></i></div>` +
      `<span>Kasa <b>%${kasaYuzde}</b> (${km.yuk.toFixed(1)} m³)</span>` +
      `<div class="shBar"><i style="width:${kasaYuzde}%;background:#5cd47d"></i></div>` +
      `<span>Taşınan <b>${toplamTasinan.toFixed(1)} m³</b> · <b>${toplamKazanc} ₺</b></span></div>` +
      `<div class="shYardim">${yardim}</div>`;
  }

  function guncelleArkaPlan(dt, px, pz) {
    const yakin = Math.hypot(px - merkez.x, pz - merkez.z) < 1600;
    santiyeGrup.visible = yakin;
    if (yerelKazi) kazi.mesh.visible = yakin;
    if (!yakin) return;
    kazi.guncelle();
    camur.guncelle(dt);
    donati.guncelle(dt);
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
    guncelleArkaPlan,

    gir(c, veri) {
      aktif = veri?.makine ?? makineler.kepce;
      kamYon = aktif.yon;
      kamEgim = 0.28;
      ilkKare = true;
      hudGuncelle();
      if (aktif.id === 'kepce') {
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
      const don = (g.basili.sol ? 1 : 0) - (g.basili.sag ? 1 : 0);
      const islak = islaklik(aktif.x, aktif.z);
      let hidroEtkin = false;

      // ---- 1) Hareket fiziği ----
      if (aktif.id === 'kepce' || aktif.id === 'dozer') {
        const maxHiz = aktif.id === 'dozer' ? 5.2 : 3.2;
        const camurFren = 1 - islak * 0.24;
        const hedef = ileri * maxHiz * camurFren;
        aktif.hiz += (hedef - aktif.hiz) * Math.min(1, dt * 4.5);
        aktif.yon += don * (aktif.id === 'dozer' ? 1.15 : 0.85) * dt;
      } else {
        const maxHiz = 15.5 * (1 - islak * 0.28);
        const hedef = ileri > 0 ? maxHiz : ileri < 0 ? -5.0 : 0;
        aktif.hiz += (hedef - aktif.hiz) * Math.min(1, dt * (ileri !== 0 ? 1.8 : 2.8));
        aktif.dir += (don * 0.45 - aktif.dir) * Math.min(1, dt * 4.5);
        aktif.yon += (aktif.hiz * Math.tan(aktif.dir) / 4.2) * (1 - islak * 0.22) * dt;
        for (const t of aktif.model.tekerler) t.rotation.x += (aktif.hiz / 0.56) * dt;
      }

      const fx = Math.sin(aktif.yon), fz = Math.cos(aktif.yon);
      const nx = aktif.x + fx * aktif.hiz * dt;
      const nz = aktif.z + fz * aktif.hiz * dt;
      if (c.zemin.icinde ? c.zemin.icinde(nx, nz, 55) : true) {
        aktif.x = nx;
        aktif.z = nz;
      } else {
        aktif.hiz = 0;
      }

      aktif.y = zeminY(aktif.x, aktif.z);
      const yOn = zeminY(aktif.x + fx * 1.8, aktif.z + fz * 1.8);
      const yAr = zeminY(aktif.x - fx * 1.8, aktif.z - fz * 1.8);
      const egim = Math.atan2(yOn - yAr, 3.6);

      aktif.model.grup.position.set(aktif.x, aktif.y, aktif.z);
      aktif.model.grup.rotation.set(-egim * 0.8, aktif.yon, 0);

      // Yönlü palet / lastik izi (kazi.iz yeni + eski imzayla uyumlu) ve çamur sıçraması
      izSayac += Math.abs(aktif.hiz) * dt;
      if (izSayac > 0.45 && kazi.icinde(aktif.x, aktif.z, 2)) {
        izSayac = 0;
        const rx = fz, rz = -fx;
        const tur = aktif.id === 'kamyon' ? 'lastik' : 'palet';
        const izEn = aktif.id === 'kamyon' ? 0.48 : 0.62;
        kazi.iz(aktif.x + rx * 1.20, aktif.z + rz * 1.20, izEn, fx, fz, tur);
        kazi.iz(aktif.x - rx * 1.20, aktif.z - rz * 1.20, izEn, fx, fz, tur);
        if (islak > 0.16 && Math.abs(aktif.hiz) > 1.0) {
          camur.yay(aktif.x - fx * 1.4 + rx * 1.15, aktif.y, aktif.z - fz * 1.4 + rz * 1.15, -fx * 1.5, 1.4, -fz * 1.5, 2);
          camur.yay(aktif.x - fx * 1.4 - rx * 1.15, aktif.y, aktif.z - fz * 1.4 - rz * 1.15, -fx * 1.5, 1.4, -fz * 1.5, 2);
        }
      }

      // ---- 2) Makineye özgü kontroller ----
      kasaUstunde = false;
      if (aktif.id === 'kepce') {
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

        // Kova yere değince kazar
        if (kovaP.y <= kZemin + 0.60 && aktif.kovaYuk < aktif.maxYuk && kazi.icinde(kovaP.x, kovaP.z, 2)) {
          const alinan = kazi.kaz(kovaP.x, kovaP.z, 2.2, 2.8 * dt);
          if (alinan > 0) {
            aktif.kovaYuk = Math.min(aktif.maxYuk, aktif.kovaYuk + alinan);
            aktif.model.toprakOran(aktif.kovaYuk / aktif.maxYuk);
            camur.yay(kovaP.x, kZemin, kovaP.z, 0, 1.7, 0, 3);
          }
        }
        // Kova açılınca (M veya fare tekerleği veya A.kova < -0.3) kamyon kasasına ya da yere döker!
        if (aktif.kovaYuk > 0.05 && (g.basili.KeyM || A.kova < -0.30)) {
          const bosalt = Math.min(aktif.kovaYuk, 3.2 * dt);
          if (kasaUstunde && makineler.kamyon.yuk < makineler.kamyon.maxYuk) {
            aktif.kovaYuk -= bosalt;
            makineler.kamyon.yuk = Math.min(makineler.kamyon.maxYuk, makineler.kamyon.yuk + bosalt);
            makineler.kamyon.model.yukOran(makineler.kamyon.yuk / makineler.kamyon.maxYuk);
            camur.yay(kasaP.x, kasaP.y + 0.7, kasaP.z, 0, -0.8, 0, 3);
            if (makineler.kamyon.yuk >= makineler.kamyon.maxYuk - 0.1) {
              bildir?.('Kamyon kasası doldu! Döküm alanına götürüp B ile dök.');
            }
          } else if (kazi.icinde(kovaP.x, kovaP.z, 2)) {
            aktif.kovaYuk -= bosalt;
            kazi.dok(kovaP.x, kovaP.z, 2.4, bosalt);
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
          if (kazi.icinde(ap.x, ap.z, 3)) kazi.dok(ap.x, ap.z, 3.0, dokMik);
          aktif.yuk -= dokMik;
          aktif.model.yukOran(aktif.yuk / aktif.maxYuk);
          // Akan toprak parçacıkları + toz bulutu
          camur.yay(ap.x, ap.y, ap.z, -fx * 1.6, -0.4, -fz * 1.6, 5);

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

      c.ses.dizelGuncelle(Math.min(1, Math.abs(aktif.hiz) / 10 + (hidroEtkin ? 0.45 : 0)), true);
      c.ses.hidrolikGuncelle(hidroEtkin);

      if (!g.fare.surukle && aktif.id === 'kamyon') {
        let fark = aktif.yon - kamYon;
        fark = Math.atan2(Math.sin(fark), Math.cos(fark));
        kamYon += fark * Math.min(1, dt * 3.0);
      }
    },

    kamera(c, dt) {
      if (!aktif) return;
      const { THREE: T, kamera } = c;
      const K = KAMERALAR[kamKipi];
      if (Math.abs(kamera.fov - 60) > 0.05) {
        kamera.fov += (60 - kamera.fov) * Math.min(1, dt * 6);
        kamera.updateProjectionMatrix();
      }
      const yatay = Math.cos(kamEgim) * K.geri;
      const hx = aktif.x - Math.sin(kamYon) * yatay;
      const hz = aktif.z - Math.cos(kamYon) * yatay;
      let hy = aktif.y + K.bakYuk + Math.sin(kamEgim) * K.geri + (K.yuk - K.bakYuk) * 0.35;
      hy = Math.max(hy, zeminY(hx, hz) + 1.2);
      if (!kamPos) kamPos = new T.Vector3(hx, hy, hz);
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new T.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 8));
      kamPos.y = Math.max(kamPos.y, zeminY(kamPos.x, kamPos.z) + 1.0);
      kamera.position.copy(kamPos);
      kamera.lookAt(aktif.x, aktif.y + K.bakYuk, aktif.z);
    },

    konum() {
      if (!aktif) return { x: merkez.x, y: zeminY(merkez.x, merkez.z), z: merkez.z, yon: 0, hiz: 0, vites: 'Şantiye', rpm: 0 };
      const ek = aktif.id === 'kepce'
        ? `Kepçe · ${aktif.kovaYuk.toFixed(1)} m³`
        : aktif.id === 'kamyon'
          ? `Kamyon · %${Math.round((aktif.yuk / aktif.maxYuk) * 100)}`
          : 'Dozer';
      return { x: aktif.x, y: aktif.y, z: aktif.z, yon: aktif.yon, hiz: Math.abs(aktif.hiz), vites: ek, rpm: 0 };
    },
  };
}
