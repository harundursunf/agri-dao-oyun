// Yaya kipi: rastgele kodla üretilen yürüyen karakter, WASD kameraya göre hareket,
// Shift koş, Space zıpla, fareyle kamera, yuzeyY teması, dik yamaçta yavaşlama,
// bina içi koruma (duvar kayması), yaya çarşısında serbest yürüme ve F ile arabaya binme.
import { oyuncuKarakteriOlustur } from '../oyuncu-karakter.js'; // oyuncu: kullanıcının verdiği görüntüdeki karakter
import { secimliKarakterKur } from '../glb-karakter.js'; // seçilen GLB karakter (MakeHuman), yüklenene kadar çizim
import { aracEngelCoz } from '../arac-engel.js'; // araçların içinden geçmesin
import { DOGU } from '../ilce.js';
import { binisYeri } from '../arac-surus.js'; // uzun aracın her yerinden binilsin
import { canliIt } from '../canli-engel.js'; // insanların ve hayvanların içinden de
import { cayTepsisi } from '../is-esya.js';
import { PROFIL } from '../stiller/ortak.js';

// Hızlar (m/s), gerçek insana göre (2026-12-18; önceden yürüme 2,7 idi: ne yürüme ne koşu). Bilgisayarda W yürür, Shift
// koşar. Telefonda joystick az itilince yavaş, yarıya kadar normal yürür, sonuna kadar itilince hafif koşar; Koş düğmesi
// koşturur. Klipler bu hızlara göre oynatılır (glb-karakter.js).
const HIZ = { yavas: 0.9, yuru: 1.55, jogAlt: 2.7, jog: 3.2, kos: 5.6 };
const JOY_OLU = 0.18, JOY_JOG = 0.8; // joystick ölü bölge ve hafif koşu eşiği (itiş oranı)
// İvme (m/s²) ve dönüş hızı (rad/sn): kalkış, duruş ve dönüş anlık değil; karakter baktığı yöne yürür, yay çizerek döner
const IVME = { yuru: 4.0, kos: 5.5, fren: 7.0, donus: 30 }; // donus: rad/s²
const donusHizi = (v) => (v < 2.2 ? 5.0 : 3.4);
// Tuş bırakılınca (2026-12-22): yürürken ~0,4 m, koşarken son iki üç adımda durur; duruş kaydı (gecis-hareket.js) kalan yola göre oynar
const durmaIvmesi = (v) => Math.min(IVME.fren, 3.0 + Math.max(0, v - 1.6) * 2.5);
const durmaYolu = (v) => { let y = 0; const n = 8, h = v / n; for (let i = 0; i < n; i++) { const o = (i + 0.5) * h; y += (o / durmaIvmesi(o)) * h; } return y; };

const KAMERALAR = [
  { geri: 4.6, yuk: 2.05, bakYuk: 1.48 },
  { geri: 8.5, yuk: 3.6, bakYuk: 1.55 },
];

export function yayaKipiKur(ctx) {
  const tohum = Math.floor(Math.random() * 1e9);
  const cizimKarakter = oyuncuKarakteriOlustur(); void tohum;
  const karakter = cizimKarakter.grup ? secimliKarakterKur(cizimKarakter) : cizimKarakter;
  karakter.grup.visible = false;
  ctx.sahne.add(karakter.grup);

  // Çay ocağı servisi için elde taşınan askılı çay tepsisi (is-esya.js)
  const tepsiGrup = cayTepsisi({ mobil: !!PROFIL.mobil });
  tepsiGrup.position.set(0.24, 1.02, 0.36);
  tepsiGrup.visible = false;
  karakter.grup.add(tepsiGrup);

  let x = 0, y = 0, z = 0, yon = 0, vy = 0, havada = false, hiz = 0, nefes = 100, yorgun = false;
  let donW = 0; // dönüş hızı (rad/sn)
  let kamYon = 0, kamEgim = 0.22, kameraKipi = 0, ilkKare = true;
  let kamPos = null;

  // Arabaya geri binme etkileşimi (araba bırakıldığı yerde durur)
  ctx.etkilesim.ekle({
    id: 'arabaya-bin',
    x: (c) => binisYeri(c.d.surus, x, z).x,
    z: (c) => binisYeri(c.d.surus, x, z).z,
    r: 4.8,
    yazi: 'F · Arabaya bin',
    kosul: (c) => c.kip.aktifAd === 'yaya',
    eylem: (c) => {
      c.ses.kapiSesi(false);
      c.kip.gec('arac');
    },
  });

  // İshak Paşa Sarayı çevresinde engelMi yalnız araç içindir (kaya adasına yürünür); yaya orada sabit kutularla (arac-engel.js) ve ince engellerle (ağaç, direk, park etmiş araba: ince-engel.js) durur
  const sarayda = (px, pz) => DOGU && px > -150 && px < 700 && pz > -280 && pz < 300;
  // ayrı kattaki iç mekân (pasaj, zindan, boks salonu): kendi zemini ve çarpışması; { yuzeyY, carpti, kameraSinir? }
  const icMekan = (c) => (c.pasaj?.icerde ? c.pasaj : c.zindan?.icerde ? c.zindan : c.boks?.icerde ? c.boks : null);
  const yuzey = (c, px, pz, mevcutY = y) => {
    const ic = icMekan(c);
    if (ic) return ic.yuzeyY(px, pz, mevcutY);
    return c.zemin.yuzeyY ? c.zemin.yuzeyY(px, pz) : c.zemin.y(px, pz);
  };

  // GLB karakteri açılıştan sonra boşta indir ve derle (yaya kipine ilk geçişte donmasın)
  if (karakter.onYukle) {
    const bas = () => karakter.onYukle(ctx);
    setTimeout(() => (typeof requestIdleCallback === 'function' ? requestIdleCallback(bas, { timeout: 4000 }) : bas()), 6000);
  }

  return {
    ad: 'yaya',
    karakter,
    karakterSec(kod) { return karakter.sec?.(kod); }, // 'cizim' | 'makehuman'
    tepsiGoster(acik) { tepsiGrup.visible = !!acik; },
    get tepsiAcik() { return tepsiGrup.visible; },

    gir(c, veri) {
      const s = c.d.surus;
      x = veri?.x ?? s.x;
      z = veri?.z ?? s.z;
      yon = veri?.yon ?? s.yon;
      y = veri?.y ?? yuzey(c, x, z, veri?.y ?? 0);
      vy = 0; havada = false; hiz = 0; nefes = 100; yorgun = false; donW = 0;
      kamYon = yon;
      kamEgim = 0.22;
      ilkKare = true;

      karakter.grup.position.set(x, y, z);
      karakter.grup.rotation.set(0, yon, 0);
      karakter.grup.visible = true;

      c.hud.ipucuAyarla(
        '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> yürü · <kbd>Shift</kbd> koş · <kbd>Boşluk</kbd> zıpla · <kbd>Q</kbd> yumruk<br>' +
        '<kbd>Fare</kbd> kamera · <kbd>C</kbd> açı · <kbd>F</kbd> etkileşim · <kbd>H</kbd> harita · <kbd>M</kbd> ses',
      );
    },

    cik() {
      karakter.grup.visible = false;
    },

    guncelle(c, dt) {
      const g = c.girdi;
      if (g.tusuAldi('KeyC')) kameraKipi = (kameraKipi + 1) % KAMERALAR.length;
      if (g.tusuAldi('KeyR') && !(c.boks?.icerde || c.pasaj?.icerde || c.zindan?.icerde)) { // iç mekândan arabaya sıçranmaz
        const s = c.d.surus;
        x = s.x + Math.cos(s.yon) * 2.2;
        z = s.z - Math.sin(s.yon) * 2.2;
        y = yuzey(c, x, z);
        vy = 0; havada = false;
      }

      // Fare sürüklemesi ile kamera döndürme
      if (g.fare.surukle) {
        kamYon -= g.fare.dx * 0.006;
        kamEgim = Math.max(-0.25, Math.min(1.05, kamEgim + g.fare.dy * 0.005));
      }

      // WASD ya da joystick, kameraya göre hareket yönü. Joystick itiş oranı hızı belirler (dokunmatik.js joyX/joyY)
      const b = g.basili;
      let ileri, yan, itis;
      if (b.joyAktif) {
        const m = Math.min(1, Math.hypot(b.joyX ?? 0, b.joyY ?? 0));
        itis = m < JOY_OLU ? 0 : m;
        ileri = itis ? b.joyY : 0; yan = itis ? -b.joyX : 0;
      } else {
        ileri = (b.gaz ? 1 : 0) - (b.fren ? 1 : 0);
        yan = (b.sol ? 1 : 0) - (b.sag ? 1 : 0);
        itis = ileri !== 0 || yan !== 0 ? 1 : 0;
      }
      // Boks salonu (boks-kose.js): torba başında ve ringde yeri, yönü ve hareketi o verir. Sokakta Q yumruk atar (yaya-yumruk.js); vuruş yokken ikisi de null, yürüme aynen sürer
      const bk = c.boks?.icerde ? c.boks.yayaKare(dt, { x, z, yon, ileri, yan, kamYon }) : c.yayaYumruk?.yayaKare(dt, { x, y, z, yon, ileri, yan, hiz, havada }) ?? null;
      if (bk) {
        x = bk.x; z = bk.z; yon = bk.yon; y = bk.y; vy = 0; havada = false; hiz = 0; donW = 0;
        karakter.grup.position.set(x, y, z);
        karakter.grup.rotation.set(0, yon, 0);
        karakter.animasyon(dt, bk.opts);
        return;
      }
      const girdiVar = itis > 0;
      if (nefes <= 8) yorgun = true; else if (nefes > 35) yorgun = false; // nefesi biten, toparlanana kadar yürür (Shift basılıyken topallamasın)
      const kosuyor = !!b.kos && !yorgun && girdiVar;

      // İrtifaya bağlı nefes/dayanıklılık (yükseklik arttıkça daha hızlı tükenir, durunca dolar)
      const irtifaCarpan = 1 + Math.max(0, (y - 2300) / 1300);

      let hedefHiz = 0, istenen = 0, donecek = 0; // istenen: dönüş bitince varılacak hız; donecek: istenen yöne kalan açı
      if (girdiVar) {
        const fx = Math.sin(kamYon), fz = Math.cos(kamYon);
        const lx = fz, lz = -fx;
        let dx = fx * ileri + lx * yan, dz = fz * ileri + lz * yan;
        const L = Math.hypot(dx, dz) || 1;
        dx /= L; dz /= L;

        // Dik yamaçta yavaşlama (yokuş yukarı eğime göre)
        const y0 = yuzey(c, x, z), y1 = yuzey(c, x + dx * 0.75, z + dz * 0.75);
        const egim = (y1 - y0) / 0.75;
        let tabanHiz;
        if (kosuyor) tabanHiz = HIZ.kos;
        else if (!b.joyAktif) tabanHiz = HIZ.yuru;
        else if (itis >= JOY_JOG) tabanHiz = HIZ.jogAlt + (HIZ.jog - HIZ.jogAlt) * Math.min(1, (itis - JOY_JOG) / (1 - JOY_JOG) * 1.6);
        else tabanHiz = HIZ.yavas + (HIZ.yuru - HIZ.yavas) * Math.min(1, (itis - JOY_OLU) / (0.6 - JOY_OLU));
        if (egim > 1.25) tabanHiz = 0; // tırmanılamaz uçurum
        else if (egim > 0.26) tabanHiz *= Math.max(0.24, 1 - (egim - 0.26) * 0.80);
        if (nefes < 10) tabanHiz *= 0.55; // nefes nefese: yavaşla

        // Nefes tüketimi (yokuş yukarı veya koşarken; yüksek irtifada hızlanır)
        const yuk = (kosuyor ? 12 : 0) + (egim > 0.10 ? egim * 18 : 0) + (y > 3500 ? 2.5 : 0);
        if (yuk > 0.1) nefes = Math.max(0, nefes - yuk * irtifaCarpan * dt);
        else nefes = Math.min(100, nefes + (8 / Math.max(1, irtifaCarpan * 0.55)) * dt);

        // Önce dön, sonra yürü: karakter baktığı yöne gider; istenen yön arkada kaldıkça hız düşer (yerinde döner,
        // koşarken yay çizer). Dönüş hızı sınırlı: dururken ve yürürken 5, koşarken 3,4 rad/sn
        const hedefYon = Math.atan2(dx, dz);
        let fark = Math.atan2(Math.sin(hedefYon - yon), Math.cos(hedefYon - yon));
        const dMax = donusHizi(hiz), dHedef = Math.max(-dMax, Math.min(dMax, fark * 10)), dA = IVME.donus * dt;
        donW += Math.max(-dA, Math.min(dA, dHedef - donW)); // dönüş de ivmeyle başlar, hedefe yumuşak oturur
        const adimDon = donW * dt;
        yon += Math.abs(adimDon) > Math.abs(fark) && adimDon * fark > 0 ? fark : adimDon;
        fark = Math.atan2(Math.sin(hedefYon - yon), Math.cos(hedefYon - yon));
        const bas = 0.2 - 0.5 * Math.max(0, Math.min(1, (hiz - 0.4) / 0.8)); // dururken önce döner, ~78°'den az kalınca adım atar; yürürken 107°
        const hiza = Math.max(0, Math.min(1, (Math.cos(fark) - bas) / (1 - bas)));
        hedefHiz = tabanHiz * hiza;
        istenen = tabanHiz; donecek = fark;
      } else {
        donW = 0;
        // Durunca nefes hızla dolar (yüksek irtifada biraz daha ağır)
        nefes = Math.min(100, nefes + (24 / Math.max(1, irtifaCarpan * 0.6)) * dt);
      }
      // Kalkış ve duruş: ivme sınırlı (yürüyüşe ~0,4 sn, koşuya ~1 sn; koşudan durmak ~0,8 sn)
      {
        const a = !girdiVar ? durmaIvmesi(hiz) : hedefHiz < hiz ? IVME.fren : hedefHiz > 3 ? IVME.kos : IVME.yuru;
        hiz += Math.max(-a * dt, Math.min(a * dt, hedefHiz - hiz));
        if (hiz < 0.02 && hedefHiz === 0) hiz = 0;
      }
      const dx = Math.sin(yon), dz = Math.cos(yon);

      // Yatay hareket + pasaj içi veya dış bina duvarı çarpışma / kayma
      const ox = x, oz = z;
      if (hiz > 0.01) {
        const mx = dx * hiz * dt, mz = dz * hiz * dt;
        const nx = x + mx, nz = z + mz;
        const ic = icMekan(c);
        if (ic) {
          if (!ic.carpti(nx, nz, y)) { x = nx; z = nz; }
          else if (!ic.carpti(nx, z, y)) x = nx;
          else if (!ic.carpti(x, nz, y)) z = nz;
        } else {
          const YARICAP = 0.42;
          const binaMi = (px, pz) =>
            c.d.dizin.icinde(px, pz) ||
            c.d.dizin.icinde(px + YARICAP, pz) || c.d.dizin.icinde(px - YARICAP, pz) ||
            c.d.dizin.icinde(px, pz + YARICAP) || c.d.dizin.icinde(px, pz - YARICAP) ||
            !!c.santiye?.yayaEngelMi?.(px, pz, YARICAP);
          // duvar, çit, direk, bank … (zemin.engelMi: arabayı durduran engeller). Oyuncu zaten içindeyse (arabadan indi, ışınlandı) çıkabilsin
          const engelde = (px, pz) => !!(sarayda(px, pz) ? c.zemin.inceMi : c.zemin.engelMi)?.call(c.zemin, px, pz), serbest = engelde(x, z);
          const engelVar = (px, pz, ux, uz) => !serbest && (engelde(px, pz) || engelde(px + ux * 0.22, pz + uz * 0.22) || engelde(px + uz * 0.2, pz - ux * 0.2) || engelde(px - uz * 0.2, pz + ux * 0.2)); // önü ve iki omzu
          const haritada = (px, pz) => (c.zemin.icinde ? c.zemin.icinde(px, pz, 55) : c.zemin.yakin.icinde(px, pz, 55));

          if (haritada(nx, nz)) {
            if (!binaMi(nx, nz)) {
              if (!engelVar(nx, nz, dx, dz)) { x = nx; z = nz; }
              else for (const a of [0.45, -0.45, 0.8, -0.8, 1.15, -1.15]) { // duvara verev yürüyünce boyunca kayar
                const ca = Math.cos(a), sa = Math.sin(a), ux = dx * ca + dz * sa, uz = dz * ca - dx * sa, L = hiz * dt * ca, qx = x + ux * L, qz = z + uz * L;
                if (!engelVar(qx, qz, ux, uz) && !binaMi(qx, qz) && haritada(qx, qz)) { x = qx; z = qz; break; }
              }
            } else {
              const kenar = c.d.dizin.enYakinKenar?.(nx, nz, 4);
              if (kenar) {
                const vn = mx * kenar.nx + mz * kenar.nz;
                const sx = x + (mx - Math.min(0, vn) * kenar.nx) + kenar.nx * 0.04;
                const sz = z + (mz - Math.min(0, vn) * kenar.nz) + kenar.nz * 0.04;
                if (!binaMi(sx, sz) && !engelVar(sx, sz, 0, 0) && haritada(sx, sz)) { x = sx; z = sz; }
              }
            }
          }
        }
      }

      // Araçlar: yaya içlerinden geçmez (arac-engel.js: trafik, park etmiş oyuncu arabası, galeri...); hareket eden araç iter.
      // İtilen nokta bina içine düşüyorsa kabul edilmez (yaya duvarla araç arasında kalır).
      if (!icMekan(c)) {
        const it = aracEngelCoz(x, y, z, 0.32, c.d.araba?.grup ?? null);
        if (it.carpti && !c.d.dizin.icinde(it.x, it.z)) { x = it.x; z = it.z; }
        const e = c.engelIt?.(x, z, 0.32); // av sahası: ağaç gövdesi, kaya, kütük, kule direği (av-saha.js)
        if (e) { x = e[0]; z = e[1]; }
        const k = canliIt(x, z, 0.26);
        if (k && !c.d.dizin.icinde(k[0], k[1])) { x = k[0]; z = k[1]; }
      }

      if (dt > 0) { const v = Math.hypot(x - ox, z - oz) / dt; if (v < hiz * 0.3) hiz = Math.max(v, hiz - 18 * dt); } // duvara dayanınca yerinde koşmaz
      // Zıplama (Space) ve zemin teması (yuzeyY)
      const zeminY = yuzey(c, x, z);
      if (!havada && g.tusuAldi('Space')) {
        vy = 5.4;
        havada = true;
      }
      if (havada) {
        vy -= 15.5 * dt;
        y += vy * dt;
        if (y <= zeminY) { y = zeminY; vy = 0; havada = false; }
      } else {
        y += (zeminY - y) * Math.min(1, dt * 18);
      }

      karakter.grup.position.set(x, y, z);
      karakter.grup.rotation.set(0, yon, 0);
      karakter.animasyon(dt, { yumruk: c.boks?.icerde, hiz, kosuyor: hiz > 2.2, havada, girdi: girdiVar, hedef: istenen, fark: donecek, kalan: girdiVar ? 0 : durmaYolu(hiz), adimCb: (k) => { c.ses.adimSesi(k); if (!icMekan(c)) c.yayaAdim?.(x, z, yon); }, zeminY: (px, pz) => yuzey(c, px, pz) }); // yayaAdim: av sahasında ayak izi
      if (tepsiGrup.visible) { // dönüşte gövde kökten biraz kayar (gecis-hareket.js O): tepsi elle birlikte gider
        const O = karakter.gecis?.O, a = O?.x ?? 0, b2 = O?.y ?? 0;
        tepsiGrup.position.set(0.24 + a * dz - b2 * dx, 1.02, 0.36 + a * dx + b2 * dz);
      }
    },

    kamera(c, dt) {
      const { THREE, kamera, d } = c;
      const K = KAMERALAR[kameraKipi];
      if (c.boks?.icerde && c.boks.kamera(c, dt)) { kamPos?.copy(kamera.position); return; } // ringde omuz arkası kamera

      // Yaya FOV: sakin 60° (koşarken 63°)
      const hedefFov = hiz > 4.2 ? 63 : 60;
      if (Math.abs(kamera.fov - hedefFov) > 0.05) {
        kamera.fov += (hedefFov - kamera.fov) * Math.min(1, dt * 6);
        kamera.updateProjectionMatrix();
      }

      const yatay = Math.cos(kamEgim) * K.geri;
      let hx = x - Math.sin(kamYon) * yatay;
      let hz = z - Math.cos(kamYon) * yatay;
      let hy = y + K.bakYuk + Math.sin(kamEgim) * K.geri + (K.yuk - K.bakYuk) * 0.4;

      // Bina içine girmeme (pasaj içindeyken dar galeriye sığsın)
      if (c.zindan?.icerde) {
        [hx, hy, hz] = c.zindan.kameraSinir(x, y, z, hx, hy, hz);
      } else if (c.boks?.icerde) {
        [hx, hy, hz] = c.boks.kameraSinir(x, y, z, hx, hy, hz);
      } else if (c.pasaj?.icerde) {
        hx = Math.max(-6.4, Math.min(6.4, hx));
        hz = Math.max(-16.2, Math.min(16.2, hz));
        hy = Math.min(hy, y + 3.4);
      } else {
        const tKes = d.dizin.kesisim?.(x, z, hx, hz);
        if (tKes !== null && tKes !== undefined) {
          const oran = Math.max(0.25, tKes * 0.84);
          hx = x + (hx - x) * oran;
          hz = z + (hz - z) * oran;
        }
      }
      hy = Math.max(hy, yuzey(c, hx, hz) + 0.65);

      if (!kamPos) kamPos = new THREE.Vector3(hx, hy, hz);
      if (ilkKare) { kamPos.set(hx, hy, hz); ilkKare = false; }
      else kamPos.lerp(new THREE.Vector3(hx, hy, hz), 1 - Math.exp(-dt * 10));
      kamPos.y = Math.max(kamPos.y, yuzey(c, kamPos.x, kamPos.z) + 0.55);

      kamera.position.copy(kamPos);
      kamera.lookAt(x, y + K.bakYuk, z);
    },

    konum() {
      return { x, y, z, yon, hiz, vites: 'Yaya', rpm: 0, nefes };
    },
  };
}
