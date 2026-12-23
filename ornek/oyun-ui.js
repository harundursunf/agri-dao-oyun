// Oyun arayüzü katmanı: Telefon (T), kurye yol gösterme (3B yön okları + parlayan hedef halkası +
// dönüş bilgisi + teslimat fişi), pasaport damgaları, başarımlar, localStorage kayıt ve açılış menüsü.
import { DOGU, ILCE, ILCE_AD, ILCE_GECIS, ilceyeGit } from './ilce.js';
import * as THREE from './lib/three.module.js';
import { ilceSecimCiz, girisGorulduMu, girisGoster } from './giris.js'; // ilçe seçimi (şematik harita) ve ilçenin hikâyeli girişi
import { DAG_NOKTALAR } from './dag.js';
import { GOREV_LISTE } from './gorevler.js';
import { KARAKTER_SECENEKLERI, karakterSecimi, karakterSecimiKaydet } from './glb-karakter.js';
import { varsayilanMevsim } from './hava.js';

const KAYIT_ANAHTAR = 'agrida_kayit_v1';

export const DAMGA_YERLERI = [
  { id: 'r1382693',     ad: 'İshak Paşa Sarayı',  x: 0,      z: 0,      r: 55 },
  { id: 'w304043708',   ad: 'Eski Bayezıd Camii', x: 277,    z: -91.9,  r: 32 },
  { id: 'w361317175',   ad: 'Ahmed-i Hani',       x: 479.4,  z: 20.1,   r: 35 },
  { id: 'n1502162942',  ad: 'Doğubayazıt Kalesi', x: 323.8,  z: -103.5, r: 48 },
  { id: 'n12862758801', ad: 'Urartu Kaya Mezarı', x: 313.7,  z: -126.1, r: 28 },
  { id: 'w95822701',    ad: 'Eski Doğubayazıt',   x: -287.9, z: 77.8,   r: 65 },
  { id: 'kucukAgri',    ad: 'Küçük Ağrı Zirvesi', x: 24501,  z: -14195, r: 45 }, // agridagi
  { id: 'ahura',        ad: 'Ahura Vadisi',       x: 17420,  z: -23188, r: 60 }, // agridagi: seyir yeri (agridagi-gorev.js)
  { id: 'meteor',       ad: 'Meteor Çukuru',      x: 23473,  z: 11066,  r: 55 },
  { id: 'nuh',          ad: 'Durupınar (Nuh)',    x: 9057,   z: 8858,   r: 120 },
  { id: 'tendurek',     ad: 'Tendürek Zirvesi',   x: -21960, z: 18280,  r: 45 },
];

export const BASARIMLAR = [
  { id: 'ilk-teslimat', ad: 'İlk Teslimat',       aciklama: 'Doğubayazıt\'ta ilk kurye işini tamamla.' },
  { id: 'saray',        ad: 'Saray Ziyaretçisi',  aciklama: 'İshak Paşa Sarayı\'na ulaş.' },
  { id: 'kale',         ad: 'Kale Gözcüsü',       aciklama: 'Doğubayazıt Kalesi\'ne çık.' },
  { id: 'pasaj',        ad: 'Çarşı Esnafı',       aciklama: 'Doğubayazıt pasajlarından birine gir.' },
  { id: 'balon',        ad: 'Gökyüzü Yolcusu',    aciklama: 'Sıcak hava balonuyla havalan.' },
  { id: 'kayak',        ad: 'Ağrı Kayakçısı',     aciklama: '3.900 m üstünde kayak yap.' },
  { id: 'zirve',        ad: '5.137 m Zirve',      aciklama: 'Büyük Ağrı zirvesine ulaş.' },
  { id: 'agridagi-defter', ad: 'Zirve Defteri',   aciklama: 'Büyük Ağrı zirvesinde (5.137 m) zirve defterini imzala.' },
  { id: 'agridagi-kucuk', ad: 'Küçük Ağrı Tırmanışı', aciklama: 'Küçük Ağrı\'nın (3.896 m) eteğinden zirvesine çık ve geri dön.' },
  { id: 'agridagi-seyir', ad: 'Vadinin Kenarında', aciklama: 'Büyük Ağrı\'da Ahura Vadisi\'ne yukarıdan bak.' },
  { id: 'meteor-nuh',   ad: 'Meteor & Durupınar', aciklama: 'Meteor Çukuru veya Durupınar\'ı ziyaret et.' },
  { id: 'taksi-soforu', ad: 'Taksi Şoförü',       aciklama: 'Doğubayazıt\'ta ilk yolcunu güvenle bırak.' },
  { id: 'cay-ustasi',   ad: 'Çay Ustası',         aciklama: 'Tepsiyi dökmeden çarşıda çay servisi yap.' },
  { id: 'rehber',       ad: 'Turist Rehberi',     aciklama: 'Otogardan turist alıp Saray\'ı gezdir.' },
  { id: 'sabah-ekmegi', ad: 'Sabah Ekmeği',       aciklama: '06:00–09:00 arası bakkallara ekmek dağıt.' },
  { id: 'slalom-sampiyonu', ad: 'Slalom Şampiyonu', aciklama: 'Ağrı Dağı kayak slalomunu tamamla.' },
  { id: 'balon-kaptani', ad: 'Balon Kaptanı',     aciklama: 'Turistlerle sıcak hava balonu turu yap.' },
  { id: 'zirve-ustasi', ad: 'Zirve Ustası',       aciklama: 'Eli\'den 5.137 m zirve görevini tamamla.' },
  { id: 'avci',         ad: 'Avcı',               aciklama: 'Yiğityatağı dağında ilk avını torbaya koy.' },
  { id: 'tendurek-defter', ad: 'Tendürek Defteri', aciklama: 'Tendürek zirvesinde (3.533 m) zirve defterini imzala.' },
  { id: 'tendurek-tirmanis', ad: 'Tendürek Tırmanışı', aciklama: 'Tendürek\'te seyir yeri, zirve, krater dibi ve göl kıyısını gez.' },
];

export function kayitOku() {
  try {
    const ham = localStorage.getItem(KAYIT_ANAHTAR);
    if (!ham) return { para: 0, gecmis: [], damgalar: [], basarimlar: [], gorevler: [], saat: 16, ayarlar: {}, garaj: { renk: '#d9842b', plaka: '04 AGR 04' } };
    const v = JSON.parse(ham);
    return {
      para: Number(v.para) || 0,
      gecmis: Array.isArray(v.gecmis) ? v.gecmis.slice(-15) : [],
      damgalar: Array.isArray(v.damgalar) ? v.damgalar : [],
      basarimlar: Array.isArray(v.basarimlar) ? v.basarimlar : [],
      gorevler: Array.isArray(v.gorevler) ? v.gorevler : [],
      saat: Number.isFinite(v.saat) ? v.saat : 16,
      ayarlar: v.ayarlar && typeof v.ayarlar === 'object' ? v.ayarlar : {},
      garaj: v.garaj && typeof v.garaj === 'object' ? v.garaj : { renk: '#d9842b', plaka: '04 AGR 04' },
    };
  } catch {
    return { para: 0, gecmis: [], damgalar: [], basarimlar: [], gorevler: [], saat: 16, ayarlar: {}, garaj: { renk: '#d9842b', plaka: '04 AGR 04' } };
  }
}

// ---- Başlangıç seçimi: gün saati, mevsim, zaman akışı (Oyna → seç → Başla; son seçim hatırlanır) ----
const BASLANGIC_ANAHTAR = 'agrida_baslangic_v1';
export const SAAT_SECENEK = [['7', 'Sabah', '07:00'], ['13', 'Öğle', '13:00'], ['16', 'İkindi', '16:00'], ['19', 'Gün batımı', '19:00'], ['22', 'Gece', '22:00'], ['simdi', 'Şimdiki saat', ''], ['kayit', 'Kaldığım yer', '']];
export const MEVSIM_SECENEK = [['takvim', 'Takvime göre'], ['ilkbahar', 'İlkbahar'], ['yaz', 'Yaz'], ['sonbahar', 'Sonbahar'], ['kis', 'Kış']];
// hız: 1 gerçek saniyede kaç oyun dakikası (zaman.js z.hiz)
export const HIZ_SECENEK = [['0', 'Durgun', 'Saat akmaz'], ['0.0166667', 'Gerçek', '1 oyun günü = 24 saat'], ['0.2', 'Yavaş', '1 oyun günü = 2 saat'], ['0.5', 'Normal', '1 oyun günü = 48 dakika'], ['1', 'Hızlı', '1 oyun günü = 24 dakika'], ['4', 'Çok hızlı', '1 oyun günü = 6 dakika']];
export function baslangicOku() {
  let v = null; try { v = JSON.parse(localStorage.getItem(BASLANGIC_ANAHTAR) ?? 'null'); } catch {}
  const var_ = (L, k) => L.some((x) => x[0] === k);
  return { saat: var_(SAAT_SECENEK, v?.saat) ? v.saat : '16', mevsim: var_(MEVSIM_SECENEK, v?.mevsim) ? v.mevsim : 'takvim', hiz: var_(HIZ_SECENEK, v?.hiz) ? v.hiz : '0.5', ilce: ILCE }; // ilce: şu an yüklü olan (ilce.js)
}
export function baslangicYaz(sec) { try { localStorage.setItem(BASLANGIC_ANAHTAR, JSON.stringify(sec)); } catch {} }

export function kayitYaz(veri) {
  try {
    localStorage.setItem(KAYIT_ANAHTAR, JSON.stringify(veri));
  } catch {
    // depolama kapalıysa sessiz geç
  }
}

// 3B yön oku geometrisi (yol üstünde parlayan düz V oku)
function okGeometrisi() {
  const s = new THREE.Shape();
  s.moveTo(0, 1.05);
  s.lineTo(0.85, -0.55);
  s.lineTo(0.35, -0.55);
  s.lineTo(0, 0.15);
  s.lineTo(-0.35, -0.55);
  s.lineTo(-0.85, -0.55);
  s.closePath();
  const g = new THREE.ShapeGeometry(s);
  g.rotateX(Math.PI / 2); // +Y ucu +Z ileri yönüne baksın (atan2(dx, dz) ile uyumlu)
  return g;
}

// Rota boyunca 150 m içindeki yön oklarını ve sıradaki dönüşü hesapla
function rotaOrnekle(noktalar, adim = 7.5, maxBoy = 155) {
  if (!noktalar || noktalar.length < 2) return [];
  const sonuc = [];
  let kalan = 3.5;
  let toplam = 0;
  for (let i = 1; i < noktalar.length && toplam < maxBoy; i++) {
    const [ax, az] = noktalar[i - 1], [bx, bz] = noktalar[i];
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz);
    if (L < 0.2) continue;
    const yon = Math.atan2(dx, dz);
    let pos = kalan;
    while (pos <= L && toplam + pos < maxBoy) {
      sonuc.push([ax + (dx / L) * pos, az + (dz / L) * pos, yon]);
      pos += adim;
    }
    kalan = pos - L;
    toplam += L;
  }
  return sonuc;
}

const GARAJ_RENKLER = [
  ['Turuncu', '#d9842b'], ['Kırmızı', '#b83226'], ['Beyaz', '#eae6dc'], ['Gümüş', '#aeb4bc'],
  ['Lacivert', '#224066'], ['Yeşil', '#2c5942'], ['Bordo', '#6e1f28'], ['Siyah', '#22252b'],
];

function yolAdiBul(x, z, yollar) {
  if (!yollar?.length) return '';
  let enAd = '', enD = 18;
  for (const r of yollar) {
    if (!r.ad || !r.p || r.p.length < 4) continue;
    for (let i = 0; i < r.p.length - 2; i += 2) {
      const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
      if (d < enD) { enD = d; enAd = r.ad; }
    }
  }
  return enAd;
}

function siradakiDonus(noktalar, yollar = null) {
  if (!noktalar || noktalar.length < 3) return { yazi: '↑ Hedefe düz devam', mesafe: 0 };
  let birikim = 0;
  for (let i = 1; i < noktalar.length - 1; i++) {
    const [ax, az] = noktalar[i - 1], [bx, bz] = noktalar[i], [cx, cz] = noktalar[i + 1];
    const u1x = bx - ax, u1z = bz - az, L1 = Math.hypot(u1x, u1z);
    const u2x = cx - bx, u2z = cz - bz, L2 = Math.hypot(u2x, u2z);
    birikim += L1;
    if (L1 < 2 || L2 < 2) continue;
    const capraz = (u1x * u2z - u1z * u2x) / (L1 * L2);
    const nokta = (u1x * u2x + u1z * u2z) / (L1 * L2);
    const aci = Math.atan2(capraz, nokta);
    if (Math.abs(aci) > 0.45) {
      const m = Math.round(birikim / 5) * 5;
      const yolAd = yolAdiBul((bx + cx) / 2, (bz + cz) / 2, yollar);
      const ek = yolAd ? `${yolAd}'a ` : '';
      return {
        yazi: aci > 0 ? `↱ ${m} m sonra ${ek}sağa dön` : `↰ ${m} m sonra ${ek}sola dön`,
        mesafe: birikim,
      };
    }
    if (birikim > 180) break;
  }
  return { yazi: '↑ Düz devam et', mesafe: 0 };
}

export function oyunUiKur(ctx, {
  isler,
  stiller,
  aktifStil,
  zaman,
  mevsim,
  hava = 'acik',
  kalite,
  meta,
  ses,
  kayit,
  yollar = null,
  onBasla,
}) {
  const { sahne, zemin } = ctx;
  const $ = (id) => document.getElementById(id);

  // Kayıttan para ve geçmişi IsYoneticisi'ne aktar
  isler.para = kayit.para;
  isler.gecmis = [...kayit.gecmis];

  const damgaSet = new Set(kayit.damgalar);
  const basarimSet = new Set(kayit.basarimlar);
  const garaj = { renk: kayit.garaj?.renk ?? '#d9842b', plaka: kayit.garaj?.plaka ?? '04 AGR 04' };
  let gorevler = null;

  function kaydet() {
    kayitYaz({
      para: isler.para,
      gecmis: isler.gecmis.slice(-15),
      damgalar: [...damgaSet],
      basarimlar: [...basarimSet],
      gorevler: gorevler?.tamamlananlar?.() ?? kayit.gorevler ?? [],
      saat: zaman ? Number(zaman.saat.toFixed(2)) : kayit.saat,
      ayarlar: { ...(kayit.ayarlar ?? {}), kalite, mevsim, hava, sessiz: ses.sessiz },
      garaj,
    });
  }
  function havaDegistir(yeniHava) {
    kayit.ayarlar = { ...(kayit.ayarlar ?? {}), hava: yeniHava };
    if (yeniHava === 'yagmur') urlDegistir({ hava: 'yagmur', mevsim: null });
    else if (yeniHava === 'kar') urlDegistir({ mevsim: 'kis', hava: null });
    else urlDegistir({ hava: null, mevsim: null });
  }

  // ---- Bildirim şeridi (damga / başarım / kurye olayı) ----
  const bildirimEl = $('bildirim');
  let bildirimZaman = 0;
  function bildir(yazi) {
    if (!bildirimEl) return;
    bildirimEl.textContent = yazi;
    bildirimEl.style.display = 'block';
    bildirimZaman = 3.8;
  }

  function damgaAc(id, ad) {
    if (damgaSet.has(id)) return;
    damgaSet.add(id);
    bildir(`Pasaport damgası: ${ad}`);
    kaydet();
    if (telAcik && aktifSekme === 'damga') sekmeCiz();
  }

  function basarimAc(id) {
    if (basarimSet.has(id)) return;
    const b = BASARIMLAR.find((x) => x.id === id);
    if (!b) return;
    basarimSet.add(id);
    bildir(`Başarım açıldı: ${b.ad}`);
    kaydet();
    if (telAcik && aktifSekme === 'damga') sekmeCiz();
  }

  // ---- 3B Kurye yol gösterme (hedef halkası + 22 yön oku) ----
  const rotaGrup = new THREE.Group();
  rotaGrup.name = 'kurye_rota_3b';
  sahne.add(rotaGrup);

  const halkaMat = new THREE.MeshBasicMaterial({ color: '#f2b938', side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
  halkaMat.userData.outlineParameters = { visible: false };
  const hedefHalka = new THREE.Mesh(new THREE.RingGeometry(2.1, 3.0, 28).rotateX(-Math.PI / 2), halkaMat);
  hedefHalka.visible = false;
  const sutunMat = new THREE.MeshBasicMaterial({ color: '#f2b938', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const hedefSutun = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 28, 16, 1, true), sutunMat);
  hedefSutun.position.y = 14;
  hedefHalka.add(hedefSutun);
  rotaGrup.add(hedefHalka);

  const MAX_OK = 22;
  const okMat = new THREE.MeshBasicMaterial({ color: '#f5c542', side: THREE.DoubleSide, transparent: true, opacity: 0.88, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  okMat.userData.outlineParameters = { visible: false };
  const okInst = new THREE.InstancedMesh(okGeometrisi(), okMat, MAX_OK);
  okInst.count = 0;
  okInst.frustumCulled = false;
  rotaGrup.add(okInst);

  let sonRota = null;
  let rotaSayac = 0;
  const rotaEl = $('rotaBilgi');
  const tmpObj = new THREE.Object3D();

  function rotaYenile(px, pz) {
    const isH = isler.hedef();
    const gorH = !isH ? gorevler?.hedef?.() : null;
    const h = isH ?? gorH;
    if (!h) {
      sonRota = null;
      hedefHalka.visible = false;
      okInst.count = 0;
      if (rotaEl) rotaEl.style.display = 'none';
      return;
    }
    const teslim = isH ? isler.etkin?.asama === 'teslim' : gorH?.tur === 'teslim';
    const renk = teslim ? '#3bd176' : '#f2b938';
    halkaMat.color.set(renk);
    sutunMat.color.set(renk);
    const hy = zemin.yuzeyY ? zemin.yuzeyY(h.x, h.z) : zemin.y(h.x, h.z);
    hedefHalka.position.set(h.x, hy + 0.16, h.z);
    hedefHalka.visible = true;

    if (isH) {
      sonRota = isler.rota(px, pz);
    } else if (gorevler?.rotaYol?.() && isler.ag) {
      sonRota = isler.ag.bul(px, pz, h.x, h.z);
    } else {
      sonRota = { nokta: [[px, pz], [h.x, h.z]], uzunluk: Math.hypot(h.x - px, h.z - pz) };
    }
    const oklar = isH || gorevler?.rotaYol?.() ? rotaOrnekle(sonRota?.nokta, 7.5, 155) : [];
    okInst.count = Math.min(MAX_OK, oklar.length);
    for (let i = 0; i < okInst.count; i++) {
      const [ox, oz, oyon] = oklar[i];
      const oy = (zemin.yuzeyY ? zemin.yuzeyY(ox, oz) : zemin.y(ox, oz)) + 0.22;
      tmpObj.position.set(ox, oy, oz);
      tmpObj.rotation.set(0, oyon, 0);
      tmpObj.scale.set(1, 1, 1);
      tmpObj.updateMatrix();
      okInst.setMatrixAt(i, tmpObj.matrix);
    }
    okInst.instanceMatrix.needsUpdate = true;
  }

  // ---- Teslimat fişi paneli ----
  const fisEl = $('fisPanel');
  const fisKapat = () => { if (fisEl) fisEl.style.display = 'none'; };
  $('fisTamam')?.addEventListener('click', fisKapat);

  function fisGoster(fis) {
    if (!fisEl) return;
    const yildiz = '★'.repeat(fis.yildiz) + '☆'.repeat(3 - fis.yildiz);
    $('fisYildiz').textContent = yildiz;
    $('fisBaslik').textContent = `${fis.is.alis.ad} · ${fis.is.yuk.ad}`;
    $('fisSatirlar').innerHTML =
      `<div><span>Süre</span><b>${fis.gecen} sn ${fis.zamaninda ? '(Zamanında)' : '(Geç)'}</b></div>` +
      `<div><span>Temel ücret</span><b>${fis.is.ucret} ₺</b></div>` +
      `<div><span>Zamanında primi</span><b style="color:#78d98b">+${fis.prim} ₺</b></div>` +
      `<div><span>Hasar kesintisi</span><b style="color:#f07b68">-${fis.kesinti} ₺</b></div>` +
      `<div class="toplam"><span>Toplam kazanç</span><b>${fis.toplam} ₺</b></div>`;
    fisEl.style.display = 'block';
  }

  // ---- Telefon arayüzü (T tuşu veya köşe simgesi) ----
  const telEl = $('telefon');
  const telIcerik = $('telIcerik');
  const telBtn = $('telBtn');
  let telAcik = false;
  let aktifSekme = 'isler';
  let mevcutTeklifler = [];
  // ---- İş yerleri (is-noktasi.js): hangi köyde / kasabada hangi iş, ücreti, gereken araç. İş burada alınmaz; iş yerinde (F) alınır ----
  let isTumu = false;
  const mesafeMetin = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace('.', ',')} km` : `${Math.round(m)} m`);
  function isYerleriHtml(k) {
    const IN = ctx.isNoktalari; if (!IN) return '';
    const liste = IN.liste(k.x, k.z), kasaba = liste.filter((n) => n.tur === 'kasaba'), koy = liste.filter((n) => n.tur === 'koy');
    const goster = [...kasaba, ...(isTumu ? koy : koy.slice(0, 5))];
    const kart = (n) => `
      <div class="telKart">
        <div class="telSatir"><b>📋 ${n.ad}</b><span>${mesafeMetin(n.uzaklik)}</span></div>
        ${n.satirlar.map((s) => `<small style="display:block;margin-top:3px">${s.ikon} <b>${s.ad}</b> · ${s.ucret}${s.gerekli ? ` · ${s.gerekli}` : ''}${s.yakinda ? ' · <i>yakında</i>' : s.acik ? ' · <span style="color:#8fd18a">açık</span>' : `<br><span style="color:#ff9d8a">🔒 ${s.mesaj ?? ''}</span>`}</small>`).join('')}
        <button type="button" class="telBtnAltin" data-harita="${n.id}" style="min-height:28px;padding:3px 12px;font-size:12px;margin-top:6px;width:auto">Haritada göster</button>
      </div>`;
    return `<div class="telUstBar"><span>İş yerleri · işi iş yerinde alırsın</span><button type="button" id="isTumBtn">${isTumu ? 'Yakındakiler' : `Hepsi (${koy.length} köy)`}</button></div>` + goster.map(kart).join('');
  }
  ctx.isNoktalari?.degisince(() => { if (telAcik && aktifSekme === 'isler' && !isler.etkin) sekmeCiz(); });

  function telefonKapat() {
    telAcik = false;
    if (telEl) telEl.style.display = 'none';
  }

  function telefonAc(sekme = aktifSekme) {
    telAcik = true;
    aktifSekme = sekme;
    if (telEl) telEl.style.display = 'flex';
    const k = ctx.kip.konum();
    if (!mevcutTeklifler.length && !isler.etkin) mevcutTeklifler = isler.teklifler(k.x, k.z, 5);
    sekmeCiz();
  }

  function telefonAcKapa() {
    if (telAcik) telefonKapat();
    else telefonAc();
  }

  telBtn?.addEventListener('click', () => telefonAcKapa());
  $('telKapat')?.addEventListener('click', telefonKapat);
  for (const btn of document.querySelectorAll('#telSekmeler button')) {
    btn.addEventListener('click', () => {
      aktifSekme = btn.dataset.sekme;
      sekmeCiz();
    });
  }

  function urlDegistir(degisiklik) {
    const p = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries(degisiklik)) {
      if (v === null || v === undefined || v === '') p.delete(k);
      else p.set(k, v);
    }
    kaydet();
    location.search = '?' + p.toString();
  }

  // Mağaza: araç dışı eşya ve haklar (ekonomi.js ESYA, mag: true); alınan "Alındı" olur
  function magazaHtml() {
    const e = ctx.ekonomi; if (!e?.magaza) return '';
    const para = e.para();
    return '<div class="telAltBaslik">Mağaza</div>' + e.magaza().map((m) => `
        <div class="telKart ${m.sahip ? 'basarimAcik' : ''}">
          <div class="telSatir"><b>${m.sahip ? '✓ ' : ''}${m.ad}</b><span class="ucret">${m.fiyat.toLocaleString('tr-TR')} ₺</span></div>
          ${m.sahip ? '<small>Alındı</small>' : m.gerek ? `<button type="button" class="telBtnAltin" disabled>Önce ${m.gerek}</button>` : `<button type="button" class="telBtnAltin" data-magaza="${m.id}" ${para >= m.fiyat ? '' : 'disabled'}>${para >= m.fiyat ? 'Satın al' : `Eksik ${(m.fiyat - para).toLocaleString('tr-TR')} ₺`}</button>`}
        </div>`).join('');
  }

  function sekmeCiz() {
    for (const btn of document.querySelectorAll('#telSekmeler button')) {
      btn.classList.toggle('etkin', btn.dataset.sekme === aktifSekme);
    }
    const saatMetin = zaman
      ? `${String(Math.floor(zaman.saat)).padStart(2, '0')}:${String(Math.floor((zaman.saat % 1) * 60)).padStart(2, '0')}`
      : '16:00';
    if ($('telSaat')) $('telSaat').textContent = saatMetin;
    if ($('telBakiye')) $('telBakiye').textContent = `${isler.para.toLocaleString('tr-TR')} ₺`;

    if (!telIcerik) return;
    if (aktifSekme === 'isler') {
      if (isler.etkin) {
        const e = isler.etkin;
        telIcerik.innerHTML = `
          <div class="telKart etkinIs">
            <b>Etkin İş · ${e.asama === 'alis' ? 'Dükkândan Al' : 'Adrese Teslim Et'}</b>
            <div>${e.alis.ad} · ${e.yuk.ad}</div>
            <small>Mesafe ${e.mesafe} m · Ücret ${e.ucret} ₺ · Hasar ${e.hasar.toFixed(1)}</small>
            <button type="button" id="isIptalBtn" class="telBtnKirmizi">İşi iptal et</button>
          </div>`;
        $('isIptalBtn')?.addEventListener('click', () => {
          isler.etkin = null;
          rotaYenile(0, 0);
          const k = ctx.kip.konum();
          mevcutTeklifler = isler.teklifler(k.x, k.z, 5);
          sekmeCiz();
        });
      } else {
        const kartlar = mevcutTeklifler.map((t, idx) => `
          <div class="telKart">
            <div class="telSatir"><b>${t.alis.ad}</b><span class="ucret">${t.ucret} ₺</span></div>
            <small>${t.yuk.ad} · ${t.mesafe} m · ~${t.dakikaBasi} ₺/dk · sana ${t.sanaUzaklik} m</small>
            <button type="button" class="telBtnAltin" data-al="${idx}">İşi al</button>
          </div>`).join('');
        telIcerik.innerHTML = isYerleriHtml(ctx.kip.konum()) +
          `<div class="telUstBar"><span>Kasaba kuryesi</span><button type="button" id="teklifYenile">Yenile</button></div>` +
          (kartlar || '<div class="telBos">Yakında uygun kurye işi bulunamadı. Çarşıya yaklaş!</div>');
        $('isTumBtn')?.addEventListener('click', () => { isTumu = !isTumu; sekmeCiz(); });
        for (const b of telIcerik.querySelectorAll('[data-harita]')) b.addEventListener('click', () => { telefonKapat(); ctx.harita?.noktaGoster?.(b.dataset.harita); });
        $('teklifYenile')?.addEventListener('click', () => {
          const k = ctx.kip.konum();
          mevcutTeklifler = isler.teklifler(k.x, k.z, 5);
          sekmeCiz();
        });
        for (const btn of telIcerik.querySelectorAll('[data-al]')) {
          btn.addEventListener('click', () => {
            const t = mevcutTeklifler[Number(btn.dataset.al)];
            if (!t) return;
            isler.kabul(t);
            const k = ctx.kip.konum();
            rotaYenile(k.x, k.z);
            bildir(`İş alındı: ${t.alis.ad} → ${t.yuk.ad}`);
            telefonKapat();
          });
        }
      }
    } else if (aktifSekme === 'gorev') {
      const tamamSay = gorevler?.tamamlananlar?.().length ?? 0;
      const akt = gorevler?.aktif ?? null;
      const sSaat = zaman?.saat ?? 16;
      const sabahMi = sSaat >= 6.0 && sSaat < 9.0;
      const aktifHtml = akt ? `
        <div class="telKart etkinIs">
          <b>Etkin Görev · ${akt.ad}</b>
          <small>${gorevler.bilgi()}</small>
          <button type="button" id="gorIptalBtn" class="telBtnKirmizi">Görevi iptal et</button>
        </div>` : '';
      const listeHtml = GOREV_LISTE.map((g) => {
        const bitti = gorevler?.tamamlandiMi?.(g.id);
        const ekmekSaatDisi = g.id === 'ekmek' && !sabahMi && zaman;
        return `
          <div class="telKart ${bitti ? 'basarimAcik' : ''}">
            <div class="telSatir"><b>${bitti ? '✓ ' : ''}${g.ad}</b><span class="ucret">${g.odul} ₺</span></div>
            <small>${g.ozet}</small>
            ${ekmekSaatDisi
              ? `<button type="button" class="telBtnAltin" data-gor-sabah="1">06:30'a al & Başlat</button>`
              : `<button type="button" class="telBtnAltin" data-gor="${g.id}">${akt?.id === g.id ? 'Yeniden başlat' : 'Başlat'}</button>`}
          </div>`;
      }).join('');
      telIcerik.innerHTML =
        `<div class="telAltBaslik">Meslek & Görev Günlüğü (${tamamSay}/${GOREV_LISTE.length})</div>` +
        aktifHtml + listeHtml;
      $('gorIptalBtn')?.addEventListener('click', () => {
        gorevler?.iptal();
        rotaYenile(0, 0);
        sekmeCiz();
      });
      for (const b of telIcerik.querySelectorAll('[data-gor]')) {
        b.addEventListener('click', () => {
          if (gorevler?.baslat(b.dataset.gor)) {
            const k = ctx.kip.konum();
            rotaYenile(k.x, k.z);
            telefonKapat();
          }
        });
      }
      telIcerik.querySelector('[data-gor-sabah]')?.addEventListener('click', () => {
        if (zaman) zaman.ayarla(6.5);
        if (gorevler?.baslat('ekmek')) {
          const k = ctx.kip.konum();
          rotaYenile(k.x, k.z);
          telefonKapat();
        }
      });
    } else if (aktifSekme === 'cuzdan') {
      const gecmisHtml = isler.gecmis.slice().reverse().map((f) => `
        <div class="telKart">
          <div class="telSatir"><b>${f.is?.alis?.ad ?? 'Teslimat'}</b><span class="ucret">+${f.toplam} ₺</span></div>
          <small>${'★'.repeat(f.yildiz)}${'☆'.repeat(3 - f.yildiz)} · ${f.gecen} sn · prim +${f.prim} ₺</small>
        </div>`).join('');
      telIcerik.innerHTML =
        `<div class="telBakiyeKutu"><small>Toplam Bakiye</small><b>${isler.para.toLocaleString('tr-TR')} ₺</b><small>${isler.gecmis.length} tamamlanan teslimat</small></div>` +
        (gecmisHtml || '<div class="telBos">Henüz teslimat yok. İşler sekmesinden ilk işini al!</div>') +
        magazaHtml();
      for (const b of telIcerik.querySelectorAll('[data-magaza]')) {
        b.addEventListener('click', () => { ctx.ekonomi?.satinAl(b.dataset.magaza); sekmeCiz(); });
      }
    } else if (aktifSekme === 'damga') {
      const damgaHtml = DAMGA_YERLERI.map((d) => {
        const varMi = damgaSet.has(d.id);
        return `<div class="damgaKutu ${varMi ? 'acik' : ''}"><span>${varMi ? '✓' : '○'}</span><b>${d.ad}</b></div>`;
      }).join('');
      const basarimHtml = BASARIMLAR.map((b) => {
        const varMi = basarimSet.has(b.id);
        return `<div class="telKart ${varMi ? 'basarimAcik' : ''}"><b>${varMi ? '★ ' : '☆ '}${b.ad}</b><small>${b.aciklama}</small></div>`;
      }).join('');
      telIcerik.innerHTML =
        `<div class="telAltBaslik">Pasaport Damgaları (${damgaSet.size}/${DAMGA_YERLERI.length})</div><div class="damgaIzgara">${damgaHtml}</div>` +
        `<div class="telAltBaslik">Başarımlar (${basarimSet.size}/${BASARIMLAR.length})</div>${basarimHtml}`;
    } else if (aktifSekme === 'ayarlar') {
      const stilSecenek = stiller.map((s, i) => `<option value="${s.kod}" ${s.kod === aktifStil.kod ? 'selected' : ''}>${i + 1}. ${s.ad}</option>`).join('');
      const sVal = zaman ? zaman.saat.toFixed(1) : '16.0';
      const renklerHtml = GARAJ_RENKLER.map(([ad, hex]) =>
        `<button type="button" class="garajRenk ${garaj.renk.toLowerCase() === hex ? 'etkin' : ''}" data-grenk="${hex}" title="${ad}" style="background:${hex}"></button>`,
      ).join('');
      telIcerik.innerHTML = `
        <div class="telAltBaslik">Garaj (Boya & Plaka)</div>
        <div class="telKart">
          <div class="garajRenkler">${renklerHtml}</div>
          <div class="garajPlaka">
            <input id="garajPlakaGirdi" type="text" maxlength="12" value="${garaj.plaka}" placeholder="04 AGR 04">
            <button type="button" id="garajPlakaBtn" class="telBtnAltin" style="margin:0">Uygula</button>
          </div>
        </div>
        <div class="telAltBaslik">Görünüm & Hava</div>
        <div class="telAyar">
          <label>Hava<select id="ayHava"><option value="acik" ${hava === 'acik' ? 'selected' : ''}>Açık</option><option value="yagmur" ${hava === 'yagmur' ? 'selected' : ''}>Yağmur</option><option value="kar" ${hava === 'kar' ? 'selected' : ''}>Kar (Kış)</option></select></label>
          <label>Görsel üslup<select id="ayStil">${stilSecenek}</select></label>
          <label>Gün saati (${saatMetin})<input id="aySaat" type="range" min="0" max="23.9" step="0.25" value="${sVal}" ${zaman ? '' : 'disabled'}></label>
          <div class="saatPreset">
            <button type="button" data-saat="7">07:00</button>
            <button type="button" data-saat="13">13:00</button>
            <button type="button" data-saat="16">16:00</button>
            <button type="button" data-saat="19.5">19:30</button>
            <button type="button" data-saat="22">22:00</button>
          </div>
          <label>Zaman akışı<select id="ayHiz">${HIZ_SECENEK.map(([k, ad, alt]) => `<option value="${k}" ${zaman && Math.abs(zaman.hiz - Number(k)) < 1e-4 ? 'selected' : ''}>${ad} · ${alt}</option>`).join('')}</select></label>
          <label>Kalite<select id="ayKalite"><option value="oto" ${kalite === 'oto' ? 'selected' : ''}>Otomatik</option><option value="normal" ${kalite === 'normal' ? 'selected' : ''}>Normal</option><option value="dusuk" ${kalite === 'dusuk' ? 'selected' : ''}>Düşük</option></select></label>
          <button type="button" id="aySes" class="telBtnAltin">${ses.sessiz ? 'Sesi Aç (M)' : 'Sesi Kapat (M)'}</button>
        </div>`;
      for (const b of telIcerik.querySelectorAll('[data-grenk]')) {
        b.addEventListener('click', () => {
          if (ctx.ekonomi && !ctx.ekonomi.kilitBildir('boya')) return; // boya paketi satın alınmadan renk değişmez
          garaj.renk = b.dataset.grenk;
          ctx.d?.araba?.renkAyarla?.(garaj.renk);
          kaydet();
          sekmeCiz();
        });
      }
      $('garajPlakaBtn')?.addEventListener('click', () => {
        if (ctx.ekonomi && !ctx.ekonomi.kilitBildir('plaka')) return; // özel plaka satın alınmadan yazılamaz
        let p = ($('garajPlakaGirdi')?.value ?? '').toUpperCase().replace(/[^0-9A-Z ]/g, '').trim();
        if (!p.startsWith('04')) p = '04 ' + p.replace(/^04\s*/, '');
        garaj.plaka = p.slice(0, 12);
        ctx.d?.araba?.plakaAyarla?.(garaj.plaka);
        kaydet();
        bildir(`Plaka güncellendi: ${garaj.plaka}`);
        sekmeCiz();
      });
      $('ayHava')?.addEventListener('change', (e) => havaDegistir(e.target.value));
      $('ayHiz')?.addEventListener('change', (e) => { if (!zaman) return; zaman.hiz = Number(e.target.value); baslangicYaz({ ...baslangicOku(), hiz: e.target.value }); bildir(`Zaman akışı: ${HIZ_SECENEK.find((x) => x[0] === e.target.value)?.[2] ?? ''}`); });
      $('ayStil')?.addEventListener('change', (e) => urlDegistir({ stil: e.target.value }));
      $('ayKalite')?.addEventListener('change', (e) => urlDegistir({ kalite: e.target.value === 'oto' ? null : e.target.value, ao: e.target.value === 'dusuk' ? '0' : null }));
      $('aySaat')?.addEventListener('input', (e) => {
        if (!zaman) return;
        zaman.ayarla(Number(e.target.value));
        sekmeCiz();
      });
      for (const b of telIcerik.querySelectorAll('[data-saat]')) {
        b.addEventListener('click', () => {
          if (!zaman) return;
          zaman.ayarla(Number(b.dataset.saat));
          kaydet();
          sekmeCiz();
        });
      }
      $('aySes')?.addEventListener('click', () => {
        const kapali = ses.sessizDegistir();
        if ($('sesDurum')) $('sesDurum').textContent = kapali ? 'Sessiz' : 'Ses açık';
        kaydet();
        sekmeCiz();
      });
    }
  }

  // ---- Açılış menüsü (ilk kare çizilince DOM'a eklenir: donmuş siyah ekran ve erken tıklama olmaz) ----
  let menuEl = null;
  let menuAcik = !document.documentElement.classList.contains('foto');
  document.documentElement.classList.toggle('menu-acik', menuAcik);
  const menuKapat = (secim = null) => {
    if (!menuAcik) return;
    menuAcik = false;
    document.documentElement.classList.remove('menu-acik');
    if (menuEl) menuEl.style.display = 'none';
    onBasla?.(secim ?? baslangicOku()); // Enter ya da deneme tarayıcısı: son seçimle
  };
  addEventListener('keydown', (e) => {
    if (menuAcik && menuEl && (e.code === 'Enter' || e.code === 'NumpadEnter')) {
      e.preventDefault();
      menuKapat();
    }
  });

  const menuSaat = () => { const s = zaman?.saat ?? 16; return `${String(Math.floor(s)).padStart(2, '0')}:${String(Math.floor((s % 1) * 60)).padStart(2, '0')}`; };
  function menuGoster() {
    if (!menuAcik || menuEl) return;
    if (ILCE_GECIS?.tur === 'yol') { menuKapat({ ...baslangicOku(), saat: 'kayit' }); return; } // başka ilçeden arabayla gelindi: menüsüz devam
    menuEl = document.createElement('div');
    menuEl.id = 'acilisMenu';
    menuEl.innerHTML =
      '<div id="menuSol">' +
        '<img class="menuLogo" src="marka/logo.png" alt="ROTA AĞRI" width="960" height="213" draggable="false">' +
        '<div id="menuDugmeler">' +
          '<button id="menuBasla" type="button">Oyna</button>' +
          '<button id="menuAv" type="button">Ava çık</button>' +
          '<button id="menuAyarlar" type="button">Ayarlar</button>' +
          '<button id="menuKontroller" type="button">Kontroller</button>' +
          '<button id="menuKunye" type="button">Künye</button>' +
        '</div>' +
      '</div>' +
      '<div id="menuAltPanel"></div>' +
      `<div id="menuAlt">${ILCE_AD}<b>·</b>${menuSaat()}<b>·</b>${(isler.para ?? 0).toLocaleString('tr-TR')} ₺</div>` +
      '<div id="menuSurum">Erken erişim</div>';
    document.body.appendChild(menuEl);
    menuEl.style.display = 'flex';
    const altEl = $('menuAltPanel');
    const secButon = (id) => {
      for (const b of document.querySelectorAll('#menuDugmeler button')) b.classList.toggle('etkin', b.id === id);
      altEl.style.display = 'block';
    };

    // Oyna → ilçe seçimi (harita) → gün saati, mevsim, zaman akışı → Başla (deneme tarayıcısında doğrudan başlar).
    // İlçe ilk kez oynanıyorsa Başla'dan sonra o ilçenin girişi oynar (giris.js), sonra oyun başlar.
    let ilceSecildi = false;
    const baslaCiz = () => {
      if (navigator.webdriver) { menuKapat(); return; }
      secButon('menuBasla');
      const sec = baslangicOku();
      if (!ilceSecildi) { ilceSecimCiz(altEl, sec, { devam: () => { if (sec.ilce !== ILCE) { kaydet(); ilceyeGit(sec.ilce, { tur: 'menu' }); return; } ilceSecildi = true; baslaCiz(); } }); return; }
      const takvimAd = MEVSIM_SECENEK.find((m) => m[0] === varsayilanMevsim())?.[1] ?? '';
      const dugme = (grup, k, ad, alt) => `<button type="button" data-k="${k}" class="${sec[grup] === k ? 'etkin' : ''}">${ad}${alt ? `<small>${alt}</small>` : ''}</button>`;
      altEl.innerHTML =
        '<h3>Oyuna başla</h3>' +
        `<div class="basBaslik">Gün saati</div><div class="basSecim" data-grup="saat">${SAAT_SECENEK.map(([k, ad, alt]) => dugme('saat', k, ad, k === 'kayit' ? menuSaat() : alt)).join('')}</div>` +
        `<div class="basBaslik">Mevsim</div><div class="basSecim" data-grup="mevsim">${MEVSIM_SECENEK.map(([k, ad]) => dugme('mevsim', k, ad, k === 'takvim' ? takvimAd : '')).join('')}</div>` +
        `<div class="basBaslik">Zaman akışı</div><div class="basSecim" data-grup="hiz">${HIZ_SECENEK.map(([k, ad]) => dugme('hiz', k, ad, '')).join('')}</div>` +
        '<div class="basNot" id="basNot"></div>' +
        '<button type="button" id="basBasla" class="basBasla">Başla</button>';
      const notYaz = () => { const h = HIZ_SECENEK.find((x) => x[0] === sec.hiz); $('basNot').textContent = `${h[2]}. Oyunda saati telefon menüsünden (T → Ayarlar) değiştirebilirsin.`; };
      for (const b of altEl.querySelectorAll('.basSecim button')) b.addEventListener('click', () => {
        sec[b.parentElement.dataset.grup] = b.dataset.k;
        for (const x of b.parentElement.children) x.classList.toggle('etkin', x === b);
        notYaz();
      });
      notYaz();
      $('basBasla')?.addEventListener('click', () => {
        baslangicYaz(sec);
        if (girisGorulduMu(sec.ilce)) { menuKapat(sec); return; }
        menuEl.style.display = 'none'; // giriş canlı sahnenin üstünde oynar; bitince oyun başlar (ilkGiris: ilk işe yol tarifi)
        girisGoster(sec.ilce, () => menuKapat({ ...sec, ilkGiris: true }));
      });
    };
    $('menuBasla')?.addEventListener('click', () => { ilceSecildi = false; baslaCiz(); });

    // Ava çık → mevsim ve gün saati → doğrudan av sahasına (Yiğityatağı dağı, kipler/av.js). Seçim ayrı saklanır.
    const avCiz = () => {
      secButon('menuAv');
      let avSec = { saat: '7', mevsim: 'kis' };
      try { avSec = { ...avSec, ...(JSON.parse(localStorage.getItem('agrida_av_baslangic_v1') ?? '{}') ?? {}) }; } catch {}
      const AV_SAAT = SAAT_SECENEK.filter(([k]) => ['7', '13', '16', '19', '22'].includes(k));
      const AV_MEVSIM = MEVSIM_SECENEK.filter(([k]) => k !== 'takvim');
      const dugme = (grup, k, ad, alt) => `<button type="button" data-k="${k}" class="${avSec[grup] === k ? 'etkin' : ''}">${ad}${alt ? `<small>${alt}</small>` : ''}</button>`;
      altEl.innerHTML =
        '<h3>Ava çık</h3>' +
        '<div class="basNot">Yiğityatağı dağı (Doğubayazıt): vadideki Kargakonmaz\'dan köye kıvrılan dağ yolu, köyden sırta tırmanan toprak yol. ' +
        'Aşağıda meşe–çam ormanı, yukarıda sarıçam, yükseklerde yer yer kar. Araban ve bir traktör sırttaki açıklıkta (~2.150 m) durur.</div>' +
        `<div class="basBaslik">Mevsim</div><div class="basSecim" data-grup="mevsim">${AV_MEVSIM.map(([k, ad]) => dugme('mevsim', k, ad, k === 'kis' ? 'Karlı' : '')).join('')}</div>` +
        `<div class="basBaslik">Gün saati</div><div class="basSecim" data-grup="saat">${AV_SAAT.map(([k, ad, alt]) => dugme('saat', k, ad, alt)).join('')}</div>` +
        '<div class="basNot">Av: geyik, yaban domuzu (tüfek), tilki, tavşan, keklik (çifte). Ayı, kurt ve dağ keçisi korunur, vurana ceza. ' +
        'Hayvanlar sabah ve akşamüstü çayıra çıkar, öğlen sık ormanda yatar; domuz ve kurt gece dolaşır. ' +
        'Seni duyar ve görürler: koşma, çömel ya da pusu kulesinde bekle. Avını kasabadaki Av Bayii\'nde sat, fişeği oradan al.</div>' +
        '<button type="button" id="avBasla" class="basBasla">Ava çık</button>';
      for (const b of altEl.querySelectorAll('.basSecim button')) b.addEventListener('click', () => {
        avSec[b.parentElement.dataset.grup] = b.dataset.k;
        for (const x of b.parentElement.children) x.classList.toggle('etkin', x === b);
      });
      $('avBasla')?.addEventListener('click', () => {
        try { localStorage.setItem('agrida_av_baslangic_v1', JSON.stringify(avSec)); } catch {}
        if (!DOGU) { kaydet(); ilceyeGit('dogubayazit', { tur: 'av', saat: avSec.saat, mevsim: avSec.mevsim }); return; } // av sahası Doğubayazıt'ta
        menuKapat({ ...baslangicOku(), saat: avSec.saat, mevsim: avSec.mevsim, av: true });
      });
    };
    $('menuAv')?.addEventListener('click', avCiz);
    if (ILCE_GECIS?.tur === 'menu') { ilceSecildi = true; baslaCiz(); } // ilçe menüden seçildi, sayfa yeni ilçeyle geldi: saat seçimine devam
    else if (ILCE_GECIS?.tur === 'av') { menuKapat({ ...baslangicOku(), saat: ILCE_GECIS.saat ?? 'kayit', mevsim: ILCE_GECIS.mevsim ?? baslangicOku().mevsim, av: true }); return; }

    let ayarSekme = 'goruntu';
    const ayarCiz = () => {
      secButon('menuAyarlar');
      const stilSec = stiller.map((s, i) => `<option value="${s.kod}" ${s.kod === aktifStil.kod ? 'selected' : ''}>${i + 1}. ${s.ad}</option>`).join('');
      let govde = '';
      if (ayarSekme === 'goruntu') {
        govde =
          `<div class="ayarSatir"><span>Görsel üslup</span><select id="mStil">${stilSec}</select></div>` +
          `<div class="ayarSatir"><span>Kalite</span><select id="mKal"><option value="oto" ${kalite === 'oto' ? 'selected' : ''}>Otomatik (FPS)</option><option value="normal" ${kalite === 'normal' ? 'selected' : ''}>Normal</option><option value="dusuk" ${kalite === 'dusuk' ? 'selected' : ''}>Düşük</option></select></div>` +
          `<div class="ayarSatir"><span>Hava</span><select id="mHava"><option value="acik" ${hava === 'acik' ? 'selected' : ''}>Açık</option><option value="yagmur" ${hava === 'yagmur' ? 'selected' : ''}>Yağmur</option><option value="kar" ${hava === 'kar' ? 'selected' : ''}>Kar (Kış)</option></select></div>` +
          `<div class="ayarSatir"><span>Karakter</span><select id="mKarakter">${KARAKTER_SECENEKLERI.map((k) => `<option value="${k.kod}" ${k.kod === karakterSecimi() ? 'selected' : ''}>${k.ad}</option>`).join('')}</select></div>`;
      } else if (ayarSekme === 'dunya') {
        govde =
          `<div class="ayarSatir"><span>Gün saati</span><div class="saatPreset" style="width:200px"><button type="button" data-ms="7">07</button><button type="button" data-ms="13">13</button><button type="button" data-ms="16">16</button><button type="button" data-ms="19.5">19:30</button><button type="button" data-ms="22">22</button></div></div>` +
          `<div class="ayarSatir"><span>Kayıtlı bakiye</span><b>${isler.para.toLocaleString('tr-TR')} ₺</b></div>` +
          `<div class="ayarSatir"><span>Damga / Başarım</span><b>${damgaSet.size}/${DAMGA_YERLERI.length} · ${basarimSet.size}/${BASARIMLAR.length}</b></div>`;
      } else {
        govde = `<div class="ayarSatir"><span>Ses</span><button type="button" id="mSes">${ses.sessiz ? 'Kapalı → Aç' : 'Açık → Kapat'}</button></div>`;
      }
      altEl.innerHTML =
        '<h3>Ayarlar</h3>' +
        `<div class="menuSekmeBar"><button type="button" data-as="goruntu" class="${ayarSekme === 'goruntu' ? 'etkin' : ''}">Görüntü</button><button type="button" data-as="dunya" class="${ayarSekme === 'dunya' ? 'etkin' : ''}">Dünya</button><button type="button" data-as="ses" class="${ayarSekme === 'ses' ? 'etkin' : ''}">Ses</button></div>` +
        govde;
      for (const b of altEl.querySelectorAll('[data-as]')) b.addEventListener('click', () => { ayarSekme = b.dataset.as; ayarCiz(); });
      $('mStil')?.addEventListener('change', (e) => urlDegistir({ stil: e.target.value }));
      $('mHava')?.addEventListener('change', (e) => havaDegistir(e.target.value));
      $('mKarakter')?.addEventListener('change', (e) => karakterSecimiKaydet(e.target.value));
      $('mKal')?.addEventListener('change', (e) => urlDegistir({ kalite: e.target.value === 'oto' ? null : e.target.value, ao: e.target.value === 'dusuk' ? '0' : null }));
      for (const b of altEl.querySelectorAll('[data-ms]')) b.addEventListener('click', () => { if (zaman) { zaman.ayarla(Number(b.dataset.ms)); kaydet(); } });
      $('mSes')?.addEventListener('click', () => { const kap = ses.sessizDegistir(); if ($('sesDurum')) $('sesDurum').textContent = kap ? 'Sessiz' : 'Ses'; kaydet(); ayarCiz(); });
    };

    $('menuAyarlar')?.addEventListener('click', ayarCiz);
    $('menuKontroller')?.addEventListener('click', () => {
      secButon('menuKontroller');
      altEl.innerHTML =
        '<h3>Kontroller</h3><div class="kontrolGrid">' +
        '<div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div><div>Sür / Yürü / Kayak / At–Katır–Eşek</div>' +
        '<div><kbd>Shift</kbd> / <kbd>Boşluk</kbd></div><div>Koş / El freni, zıpla, balon brülörü</div>' +
        '<div><kbd>F</kbd></div><div>İn–bin, bilgi, pasaj, kayak, yakıt, esnaf</div>' +
        '<div><kbd>T</kbd> / <kbd>H</kbd> / <kbd>P</kbd></div><div>Telefon · Harita · Fotoğraf modu</div>' +
        '<div><kbd>C</kbd> / <kbd>Fare</kbd></div><div>Kamera açısı / Serbest bakış</div>' +
        '<div><kbd>J</kbd><kbd>L</kbd><kbd>I</kbd><kbd>K</kbd><kbd>U</kbd><kbd>O</kbd><kbd>N</kbd><kbd>M</kbd></div><div>Kepçe kabin, bom, arm, kova</div>' +
        '<div><kbd>R</kbd><kbd>G</kbd> / <kbd>B</kbd></div><div>Dozer bıçağı / Kamyon damperi</div>' +
        '<div><kbd>Tık</kbd> / <kbd>Sağ tık</kbd> <kbd>V</kbd></div><div>Av: ateş / dürbün (önce tıkla: fare kilitlenir, Esc bırakır)</div>' +
        '<div><kbd>R</kbd> / <kbd>C</kbd> / <kbd>Shift</kbd></div><div>Av: doldur / çömel / koş (dürbünde nefes tut)</div>' +
        '<div><kbd>M</kbd> / <kbd>1</kbd>–<kbd>7</kbd></div><div>Ses / Görsel üslup</div>' +
        '</div>';
    });
    $('menuKunye')?.addEventListener('click', () => {
      secButon('menuKunye');
      altEl.innerHTML =
        '<h3>Künye</h3>' +
        `<p style="margin:0 0 8px;font-size:12px;color:var(--mut)">${meta.atif}</p>` +
        '<p style="margin:0;font-size:12px;color:var(--mut)">Kaynaklar: TDV İslâm Ansiklopedisi, T.C. Kültür ve Turizm Bakanlığı, T.C. Ağrı Valiliği, HGM / TDF (Ağrı Dağı 5.137 m). Tüm 3B yapılar, dokular ve sesler kodla üretilmiştir.</p>';
    });
  }

  // ---- Her kare güncelleme ----
  let gecenOyunSn = 0;
  let kayitSayac = 0;

  function guncelle(dt, k) {
    gecenOyunSn += dt;
    kayitSayac += dt;
    if (kayitSayac > 15) { kayitSayac = 0; kaydet(); }

    if (bildirimZaman > 0) {
      bildirimZaman -= dt;
      if (bildirimZaman <= 0 && bildirimEl) bildirimEl.style.display = 'none';
    }

    // Hedef halka nabız animasyonu
    if (hedefHalka.visible) {
      const s = 1 + Math.sin(gecenOyunSn * 4.5) * 0.12;
      hedefHalka.scale.set(s, 1, s);
    }

    // Kurye işi durum güncelleme (6 m'ye girince otomatik alış/teslim)
    const olay = isler.guncelle(k.x, k.z, gecenOyunSn);
    if (olay?.olay === 'alindi') {
      bildir(`Yük alındı: ${olay.is.yuk.ad} → teslim adresine götür!`);
      rotaYenile(k.x, k.z);
    } else if (olay?.olay === 'teslim') {
      fisGoster(olay.fis);
      basarimAc('ilk-teslimat');
      mevcutTeklifler = [];
      rotaYenile(k.x, k.z);
      kaydet();
    }

    // Etkin işte veya meslek görevinde 2 sn'de bir rotayı güncelle + HUD bilgisini yenile
    if (isler.etkin || gorevler?.aktif) {
      rotaSayac += dt;
      if (rotaSayac >= 2.0) {
        rotaSayac = 0;
        rotaYenile(k.x, k.z);
      }
      if (rotaEl) {
        if (isler.etkin) {
          const e = isler.etkin;
          const h = isler.hedef();
          const kalanMes = Math.round(sonRota?.uzunluk ?? Math.hypot(h.x - k.x, h.z - k.z));
          const don = siradakiDonus(sonRota?.nokta, yollar);
          const sureSatir = e.asama === 'teslim'
            ? ` · Süre ${Math.max(0, Math.round(e.sure - (gecenOyunSn - e.baslangic)))} sn`
            : '';
          rotaEl.innerHTML =
            `<b>${e.asama === 'alis' ? 'ALIŞ' : 'TESLİM'} · ${e.alis.ad}</b> (${e.yuk.ad})<br>` +
            `<small>${don.yazi} · ${kalanMes > 1000 ? (kalanMes / 1000).toFixed(1) + ' km' : kalanMes + ' m'}${sureSatir}</small>`;
        } else {
          const h = gorevler.hedef();
          const kalanMes = h ? Math.round(sonRota?.uzunluk ?? Math.hypot(h.x - k.x, h.z - k.z)) : 0;
          const donYazi = gorevler.rotaYol() ? `${siradakiDonus(sonRota?.nokta, yollar).yazi} · ` : '';
          rotaEl.innerHTML =
            `<b>GÖREV · ${gorevler.aktif.ad}</b><br>` +
            `<small>${gorevler.bilgi()} · ${donYazi}${kalanMes > 1000 ? (kalanMes / 1000).toFixed(1) + ' km' : kalanMes + ' m'}</small>`;
        }
        rotaEl.style.display = 'block';
      }
    } else if (rotaEl) {
      if (hedefHalka.visible) rotaYenile(k.x, k.z);
      rotaEl.style.display = 'none';
    }

    // Pasaport damgaları & başarımlar denetimi (pasaj dışındayken)
    if (!ctx.pasaj?.icerde) {
      for (const d of DOGU ? DAMGA_YERLERI : []) {
        if (!damgaSet.has(d.id) && Math.hypot(k.x - d.x, k.z - d.z) < d.r) {
          damgaAc(d.id, d.ad);
          if (d.id === 'r1382693') basarimAc('saray');
          if (d.id === 'n1502162942') basarimAc('kale');
          if (d.id === 'meteor' || d.id === 'nuh') basarimAc('meteor-nuh');
        }
      }
      if (DOGU && !basarimSet.has('zirve') && (k.y >= 5060 || Math.hypot(k.x - DAG_NOKTALAR.zirve.x, k.z - DAG_NOKTALAR.zirve.z) < 95)) {
        basarimAc('zirve');
      }
      if (!basarimSet.has('kayak') && ctx.kip.aktifAd === 'kayak') basarimAc('kayak');
      if (!basarimSet.has('balon') && ctx.kip.aktifAd === 'balon' && k.y > zemin.y(k.x, k.z) + 12) basarimAc('balon');
    } else {
      if (!basarimSet.has('pasaj')) basarimAc('pasaj');
    }

    // Telefon açıkken saat göstergesini taze tut
    if (telAcik && $('telSaat') && zaman) {
      $('telSaat').textContent = `${String(Math.floor(zaman.saat)).padStart(2, '0')}:${String(Math.floor((zaman.saat % 1) * 60)).padStart(2, '0')}`;
    }
  }

  return {
    get menuAcik() { return menuAcik; },
    menuGoster,
    get telAcik() { return telAcik; },
    telefonAcKapa,
    telefonKapat,
    fisKapat,
    etkinRota: () => sonRota?.nokta ?? null,
    baglaGorevler(g) { gorevler = g; },
    basarimAc,
    kaydet,
    guncelle,
    bildir,
  };
}
