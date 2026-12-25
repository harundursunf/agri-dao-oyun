// Kasaba dışı trafik (D100 Gürbulak sınır yolu tırları, şehirlerarası otobüsler ve köy yolları).
// Sözleşme:
//   export function kirTrafikKur(ctx, { mobil } = {}) →
//     { grup, guncelle(dt, kamera), dispose(), sayi(), araclar, durum() }
// Kural: yalnız kasaba dışı yolları (`!y.kasaba`) kullanır; kasabadaki trafik.js'e dokunmaz.
// Performans: masaüstünde ≤ 16, telefonda ≤ 6 araç; araç başına ≤ 3 çizim (ic:false); guncelle ≤ 0,5 ms/kare.
import * as THREE from './lib/three.module.js';
import { aracModeliOlustur, rastgeleTirPlaka } from './araclar-modeller.js';
import { aracKaynagiEkle, kutuCakisma } from './arac-engel.js'; // yaya araçların içinden geçmesin; oyuncunun aracıyla kutu kutuya çarpışma
import { kilitMi, uzaklasir } from './trafik-kilit.js';
import { aracOturt, gorunenYuzey } from './teker-temas.js'; // dört tekerin altındaki görünen yüzeyden duruş

const KOVA_BOY = 250;          // Uzamsal yol kovası boyutu (m)
const DOGUM_MIN = 400;         // Oyuncudan en yakın doğum mesafesi (m)
const DOGUM_MAX = 2000;        // Oyuncudan en uzak doğum mesafesi (m)
const SILME_MES = 2500;        // Bu mesafeden uzakta araç silinir / yeniden doğar

const CEKICI_RENK = ['#eceae2', '#d9dce0', '#b83226', '#1f4978', '#2f5e48', '#464d56'];
const DORSE_TENTE = ['#d8d6ce', '#295480', '#b5382a', '#e4e0d4', '#4d5b68', '#d6a632'];
const DORSE_KONT  = ['#275878', '#9c3628', '#366844', '#c48628', '#3c4858'];
const OTOBUS_RENK = ['#f2f0e8', '#e2e5ea', '#d6d4cc'];
const OTOBUS_SERIT = ['#1e4b82', '#9e2a28', '#285e46', '#c88a24'];
const BINEK_RENK  = ['#f0eee8', '#c6c9ce', '#5c636e', '#26496e', '#b5382a', '#2f5e48', '#383d46'];

// dingiller: [ön, arka, teker yarı açıklığı, ortadaki dingil] (modellerin teker altlarından ölçüldü: araclar/arac-oturus-dene.mjs model)
const AKS = { tir: [4.35, -4.45, 1.1, 1.35], otobus: [3.45, -2.85, 1.1], sedan: [1.3, -1.28, 0.72], hatchback: [1.24, -1.24, 0.72], taksi: [1.3, -1.28, 0.72], panelvan: [1.77, -1.38, 0.82], kamyonet: [1.54, -1.46, 0.8], minibus: [1.95, -1.45, 0.82], traktor: [1.2, -3.68, 0.82, -0.95] }, _o = {};
const ARAC_OLCU = {
  tir:       { yariBoy: 6.5, yariEn: 1.32, agir: true,  mesafe: 26, hizAna: 19.4, hizAra: 15.0, hizKoy: 9.0 },
  otobus:    { yariBoy: 5.8, yariEn: 1.30, agir: true,  mesafe: 22, hizAna: 22.8, hizAra: 16.5, hizKoy: 9.5 },
  sedan:     { yariBoy: 2.3, yariEn: 0.94, agir: false, mesafe: 15, hizAna: 25.0, hizAra: 18.0, hizKoy: 10.5 },
  hatchback: { yariBoy: 2.1, yariEn: 0.92, agir: false, mesafe: 14, hizAna: 24.5, hizAra: 17.8, hizKoy: 10.5 },
  taksi:     { yariBoy: 2.3, yariEn: 0.94, agir: false, mesafe: 15, hizAna: 25.0, hizAra: 18.0, hizKoy: 10.5 },
  panelvan:  { yariBoy: 2.7, yariEn: 1.02, agir: false, mesafe: 16, hizAna: 22.2, hizAra: 16.5, hizKoy: 10.0 },
  kamyonet:  { yariBoy: 2.6, yariEn: 1.00, agir: false, mesafe: 16, hizAna: 21.5, hizAra: 16.2, hizKoy: 10.2 },
  minibus:   { yariBoy: 3.0, yariEn: 1.04, agir: false, mesafe: 18, hizAna: 21.0, hizAra: 15.8, hizKoy: 9.8 },
  traktor:   { yariBoy: 3.6, yariEn: 1.02, agir: true,  mesafe: 16, hizAna: 10.0, hizAra: 8.5,  hizKoy: 7.2 },
};

// Yol sınıfına göre araç dağılımı (D100 anayolda ~%50 tır; köy yolunda traktör/kamyonet/minibüs)
function turSec(sinif, r = Math.random()) {
  if (sinif === 'ana') {
    if (r < 0.50) return 'tir';
    if (r < 0.64) return 'sedan';
    if (r < 0.74) return 'hatchback';
    if (r < 0.87) return 'otobus';
    if (r < 0.94) return 'panelvan';
    return 'kamyonet';
  }
  if (sinif === 'ara') {
    if (r < 0.30) return 'sedan';
    if (r < 0.48) return 'hatchback';
    if (r < 0.72) return 'kamyonet';
    if (r < 0.90) return 'minibus';
    return 'taksi';
  }
  // Köy / toprak yol: traktör (römorklu), kamyonet, minibüs
  if (r < 0.44) return 'traktor';
  if (r < 0.78) return 'kamyonet';
  return 'minibus';
}

function yolSinifi(tur, yuzey) {
  if (tur === 'ana') return 'ana';
  if (tur === 'ara' && yuzey === 'asfalt') return 'ara';
  return 'koy';
}

// tek: bölünmüş yolun bir kolu (veride ty). Sağ şeridin ortası eksenin 1,05 m sağında, sol şerit ondan 3,4 m solda (yol-malzeme.js çizgileriyle aynı)
const SOL_SERIT = 3.4;
function seritKaymasi(sinif, tek) {
  if (tek) return sinif === 'ana' ? 1.05 : 0.6;
  if (sinif === 'ana') return 2.4;
  if (sinif === 'ara') return 1.85;
  return 0.95; // dar köy/toprak yolunda ortaya yakın
}

// Kısa, uzaklığa bağlı tır havalı kornası (isteğe bağlı, sessizse veya Node'daysa çalışmaz)
let _kornaCtx = null;
function tirKornasiCal(mesafe, ses) {
  if (typeof window === 'undefined' || ses?.sessiz) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  try {
    if (!_kornaCtx) _kornaCtx = new AC();
    if (_kornaCtx.state === 'suspended') return;
    const t = _kornaCtx.currentTime;
    const vol = Math.max(0.005, Math.min(0.06, (1 - mesafe / 90) * 0.06));
    const flt = _kornaCtx.createBiquadFilter();
    flt.type = 'lowpass'; flt.frequency.value = 540;
    const g = _kornaCtx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.04);
    g.gain.setValueAtTime(vol, t + 0.36);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
    flt.connect(g); g.connect(_kornaCtx.destination);
    for (const f of [165, 208]) {
      const o = _kornaCtx.createOscillator();
      o.type = 'sawtooth'; o.frequency.value = f;
      o.connect(flt); o.start(t); o.stop(t + 0.50);
    }
  } catch {}
}

export function kirTrafikKur(ctx = {}, sec = {}) {
  const sahne = sec.sahne ?? ctx?.sahne ?? null;
  const mobil = !!(sec.mobil ?? ctx?.mobil);
  const maksAktif = Math.min(sec.sinir ?? (mobil ? 6 : 16), mobil ? 6 : 16);
  const gorMes = mobil ? 950 : 1750;
  const darbeCb = sec.darbeCb ?? ((s) => ctx?.isler?.darbe?.(s));

  const grup = new THREE.Group();
  grup.name = 'kir_trafik';
  if (sahne) sahne.add(grup);

  // ---------------- 1) Kasaba dışı yol ağı dizini ----------------
  let agSurum = -1;
  let dugumX = [];
  let dugumZ = [];
  let komsu = [];     // komsu[u] = [{ v, L, fx, fz, sinif, yuzey, serit }]
  let kenarKova = new Map(); // kovaAnah(gx, gz) → [{ u, v, ax, az, bx, bz, L, fx, fz, sinif, yuzey, serit }]
  const kovaAnah = (a, c) => (a + 4096) * 8192 + (c + 4096);
  let kenarSayisi = 0;

  function agKur() {
    const yolAgi = sec.yolAgi ?? ctx?.yolAgi;
    const yollar = yolAgi?.yollar;
    if (!Array.isArray(yollar) || !yollar.length) return false;
    const kirYollar = yollar.filter((y) => !y.kasaba && Array.isArray(y.n) && y.n.length >= 2);
    if (!kirYollar.length) return false;

    dugumX = []; dugumZ = []; komsu = []; kenarKova = new Map(); kenarSayisi = 0;
    const anah = new Map();
    const dugumAl = (x, z) => {
      const k = (Math.round(x * 0.5) + 131072) * 262144 + (Math.round(z * 0.5) + 131072); // sayı anahtar (eskiden yazı: köy yolları eklenince ağ ~0,8 sn kuruluyordu)
      let id = anah.get(k);
      if (id === undefined) {
        id = dugumX.length;
        dugumX.push(x); dugumZ.push(z); komsu.push([]);
        anah.set(k, id);
      }
      return id;
    };
    const kovayaEkle = (kenar) => {
      const mx = (kenar.ax + kenar.bx) * 0.5, mz = (kenar.az + kenar.bz) * 0.5;
      const k = kovaAnah(Math.floor(mx / KOVA_BOY), Math.floor(mz / KOVA_BOY));
      let L = kenarKova.get(k);
      if (!L) { L = []; kenarKova.set(k, L); }
      L.push(kenar);
    };

    for (const y of kirYollar) {
      const sinif = yolSinifi(y.tur, y.yuzey);
      const yuzey = y.yuzey ?? (sinif === 'koy' ? 'toprak' : 'asfalt');
      const tek = !!y.ty, serit = seritKaymasi(sinif, tek); // bölünmüş yolda yalnız gidiş yönü (eskiden iki yön de giriyordu: ters yönden tır geliyordu)
      const pts = y.n;
      let u = dugumAl(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        const v = dugumAl(pts[i][0], pts[i][1]);
        if (v === u) continue;
        const ax = dugumX[u], az = dugumZ[u], bx = dugumX[v], bz = dugumZ[v];
        const dx = bx - ax, dz = bz - az;
        const L = Math.hypot(dx, dz);
        if (L < 4) { u = v; continue; }
        const fx = dx / L, fz = dz / L;
        const k1 = { u, v, ax, az, bx, bz, L, fx, fz, sinif, yuzey, serit, sollar: tek && sinif === 'ana' };
        const k2 = { u: v, v: u, ax: bx, az: bz, bx: ax, bz: az, L, fx: -fx, fz: -fz, sinif, yuzey, serit };
        komsu[u].push(k1);
        kovayaEkle(k1);
        kenarSayisi++;
        if (!tek) { komsu[v].push(k2); kovayaEkle(k2); kenarSayisi++; }
        u = v;
      }
    }
    agSurum = yolAgi.surum ?? 1;
    return kenarSayisi > 0;
  }

  // İlçe yolları hazırsa hemen kur; değilse Promise bitince otomatik kur
  const ilkYolAgi = sec.yolAgi ?? ctx?.yolAgi;
  agKur();
  ilkYolAgi?.hazir?.then?.(() => { agKur(); });

  // ---------------- 2) Araç havuzu (tür başına yeniden kullanılır; ≤ 3 çizim/araç) ----------------
  const havuz = new Map(); // tur → [aracSlot, ...]
  const aktifler = [];     // şu an yolda olan en çok maksAktif araç
  const engelSil = aracKaynagiEkle((cb) => { for (const a of aktifler) if (a.grup.visible) cb(a.grup); });
  let slotSayac = 0;

  let yeniModel = false; // son doğumda havuzda yoktu, model kuruldu (telefonda doğum aralığı için)
  function slotAl(tur) {
    let liste = havuz.get(tur);
    if (!liste) { liste = []; havuz.set(tur, liste); }
    for (const s of liste) {
      if (!s.aktif) return s;
    }
    const idx = slotSayac++;
    const opt = { ic: false, mobil };
    if (tur === 'tir') {
      opt.renk = CEKICI_RENK[idx % CEKICI_RENK.length];
      opt.yukTipi = (idx % 3 === 0) ? 'konteyner' : 'tente';
      opt.dorseRenk = opt.yukTipi === 'konteyner'
        ? DORSE_KONT[idx % DORSE_KONT.length]
        : DORSE_TENTE[idx % DORSE_TENTE.length];
      opt.ulke = (idx % 5 < 2) ? 'IR' : 'TR'; // ~%40 İran, ~%60 Türk sınır tırı!
      opt.plaka = rastgeleTirPlaka(opt.ulke);
    } else if (tur === 'otobus') {
      opt.renk = OTOBUS_RENK[idx % OTOBUS_RENK.length];
      opt.seritRenk = OTOBUS_SERIT[idx % OTOBUS_SERIT.length];
    } else if (tur === 'traktor') {
      opt.renk = (idx & 1) ? '#b82924' : '#1f5599';
      opt.romork = true;
    } else if (tur === 'taksi') {
      opt.renk = '#f2be1a';
    } else if (tur === 'minibus') {
      opt.renk = '#f0eee6';
    } else {
      opt.renk = BINEK_RENK[idx % BINEK_RENK.length];
    }
    const model = aracModeliOlustur(tur, opt);
    yeniModel = true;
    model.grup.visible = false;
    grup.add(model.grup);
    const olcu = ARAC_OLCU[tur] ?? ARAC_OLCU.sedan;
    const slot = {
      id: idx,
      tur,
      ulke: opt.ulke ?? 'TR',
      yukTipi: opt.yukTipi ?? null,
      model,
      grup: model.grup,
      olcu,
      aktif: false,
      kenar: null,
      sonrakiKenar: null,
      t: 0,
      x: 0, y: 0, z: 0,
      yon: 0, egim: 0,
      hiz: 0, hedefHiz: 15,
      fren: false,
      engelSure: 0,
      kornaBekle: 0,
      darbeBekle: 0,
      o: 0, sol: 0, solSure: 0, // eksenden uzaklık (sağ +); sol şeride geçiş (sollama)
      uzakSay: idx & 3,
      _sonFar: -1,
      _sonFren: null,
    };
    liste.push(slot);
    return slot;
  }

  function sonrakiKenarSec(kenar, tur) {
    const cikislar = komsu[kenar.v];
    if (!cikislar?.length) return null;
    const agirMi = tur === 'tir' || tur === 'otobus';
    let en = null, enPuan = -999;
    for (const k of cikislar) {
      if (k.v === kenar.u) continue; // U dönüşü yok
      if (agirMi && k.sinif === 'koy') continue; // tır/otobüs toprak köy patikasına sapmaz
      const dot = kenar.fx * k.fx + kenar.fz * k.fz;
      if (dot < -0.35) continue;
      // Aynı yol sınıfı + düz devam öncelikli, kavşakta hafif çeşitlilik
      const sinifPuan = (k.sinif === kenar.sinif ? 1.4 : (k.sinif === 'ana' ? 0.9 : 0.0));
      const puan = dot * 1.8 + sinifPuan + Math.random() * 0.65;
      if (puan > enPuan) { enPuan = puan; en = k; }
    }
    return en;
  }

  function hedefHizHesapla(a, zemin) {
    const k = a.kenar;
    if (!k) return 10;
    let h = k.sinif === 'ana' ? a.olcu.hizAna : (k.sinif === 'ara' ? a.olcu.hizAra : a.olcu.hizKoy);
    // Yüzey ve zemin türüne göre hız (toprak yavaş, çamur daha yavaş)
    const zTur = zemin?.zeminTuru?.(a.x, a.z) ?? k.yuzey;
    if (zTur === 'camur') h *= 0.44;
    else if (zTur === 'toprak' || k.yuzey === 'toprak') h *= 0.68;
    else if (k.yuzey === 'stabilize') h *= 0.80;

    // Virajda yavaşlama (sonraki kenar ile açı)
    if (a.sonrakiKenar && (1 - a.t) * k.L < 55) {
      const dot = Math.max(-1, Math.min(1, k.fx * a.sonrakiKenar.fx + k.fz * a.sonrakiKenar.fz));
      if (dot < 0.94) h *= Math.max(0.38, 0.45 + 0.55 * Math.max(0, dot));
    }

    // Yokuşta ağır tır / otobüs yavaşlar
    if (a.olcu.agir && a.egim > 0.025) {
      h *= Math.max(0.58, 1 - a.egim * 3.8);
    }
    return Math.max(4.5, h);
  }

  function yukseklikAl(zemin, x, z) {
    if (!zemin) return 0;
    return gorunenYuzey(zemin)(x, z); // köyde çizilen karo ve yol kesiti (yuzeyY ondan santimlerce ayrılır)
  }

  // ---------------- 3) Doğum / Silme (400–2000 m, görüş dışı) ----------------
  const _kamIleri = new THREE.Vector3(0, 0, -1);
  let dogumBekle = 0;

  function adayKenarBul(ox, oz, kamFx, kamFz, minR, maxR, koyLimitiDolu) {
    const gx0 = Math.floor(ox / KOVA_BOY), gz0 = Math.floor(oz / KOVA_BOY);
    const rK = Math.ceil(maxR / KOVA_BOY);
    const anaAday = [], araAday = [], koyAday = [];

    for (let dx = -rK; dx <= rK; dx++) {
      for (let dz = -rK; dz <= rK; dz++) {
        const list = kenarKova.get(kovaAnah(gx0 + dx, gz0 + dz));
        if (!list) continue;
        for (let i = 0; i < list.length; i++) {
          const k = list[i];
          if (koyLimitiDolu && k.sinif === 'koy') continue;
          const mx = (k.ax + k.bx) * 0.5, mz = (k.az + k.bz) * 0.5;
          const ex = mx - ox, ez = mz - oz;
          const mes = Math.hypot(ex, ez);
          if (mes < minR || mes > maxR) continue;
          // Görüş dışı koruma: yakın-orta mesafede tam kamera önünde ani beliriş olmasın
          if (mes < 750 && kamFx !== null) {
            const dot = (ex * kamFx + ez * kamFz) / (mes || 1);
            if (dot > 0.72) continue;
          }
          if (k.sinif === 'ana') anaAday.push(k);
          else if (k.sinif === 'ara') araAday.push(k);
          else koyAday.push(k);
        }
      }
    }

    // D100 anayol yakındaysa tır trafiği ağırlıklı olsun; yoksa ara/köy yolları seyrek dolsun
    const r = Math.random();
    if (anaAday.length && (r < 0.72 || (!araAday.length && !koyAday.length))) {
      return anaAday[Math.floor(Math.random() * anaAday.length)];
    }
    if (araAday.length && (r < 0.88 || !koyAday.length)) {
      return araAday[Math.floor(Math.random() * araAday.length)];
    }
    if (koyAday.length) {
      return koyAday[Math.floor(Math.random() * koyAday.length)];
    }
    return null;
  }

  function aracDogur(ox, oz, kamFx, kamFz, zemin, minR = DOGUM_MIN, maxR = DOGUM_MAX) {
    if (aktifler.length >= maksAktif || !kenarSayisi) return false;
    // Köy/toprak yollarda çok seyrek trafik (en çok 3 masaüstü / 2 mobil)
    let koySay = 0;
    for (let i = 0; i < aktifler.length; i++) if (aktifler[i].kenar?.sinif === 'koy') koySay++;
    const koyDolu = koySay >= (mobil ? 2 : 3);

    const k = adayKenarBul(ox, oz, kamFx, kamFz, minR, maxR, koyDolu);
    if (!k) return false;

    const t = 0.15 + Math.random() * 0.7;
    const x = k.ax + (k.bx - k.ax) * t - k.fz * k.serit;
    const z = k.az + (k.bz - k.az) * t + k.fx * k.serit;

    // Diğer araçlarla çakışmadan doğsun (≥ 48 m aralık)
    for (let i = 0; i < aktifler.length; i++) {
      if (Math.hypot(aktifler[i].x - x, aktifler[i].z - z) < 48) return false;
    }

    const tur = turSec(k.sinif);
    const a = slotAl(tur);
    a.aktif = true;
    a.kenar = k;
    a.sonrakiKenar = sonrakiKenarSec(k, tur);
    a.t = t;
    a.x = x;
    a.z = z;
    a.y = yukseklikAl(zemin, x, z);
    a.yon = Math.atan2(k.fx, k.fz);
    a.egim = 0;
    a.hedefHiz = hedefHizHesapla(a, zemin);
    a.hiz = a.hedefHiz * 0.85;
    a.fren = false;
    a.engelSure = 0;
    a.darbeBekle = 0;
    a.o = k.serit; a.sol = 0; a.solSure = 0;
    a.grup.position.set(a.x, a.y, a.z);
    a.grup.rotation.set(0, a.yon, 0);
    a.grup.visible = Math.hypot(x - ox, z - oz) <= gorMes;
    aktifler.push(a);
    return true;
  }

  function aracSil(idx) {
    const a = aktifler[idx];
    a.aktif = false;
    a.grup.visible = false;
    a.kenar = null;
    a.sonrakiKenar = null;
    aktifler.splice(idx, 1);
  }

  // Gece faktörü (trafik.js kalıbıyla aynı: > 0.2 olunca farlar yanar)
  function geceOku() {
    if (typeof sec.geceAl === 'function') return sec.geceAl();
    const saat = ctx?.o?.zaman?.saat;
    if (!Number.isFinite(saat)) return 0;
    if (saat >= 20 || saat <= 5.2) return 1;
    if (saat > 18.5) return (saat - 18.5) / 1.5;
    if (saat < 6.5) return (6.5 - saat) / 1.3;
    return 0;
  }

  // ---------------- 4) Her kare güncellemesi (≤ 0,5 ms/kare) ----------------
  function guncelle(dt, kamera) {
    const dtC = Math.min(dt || 0.016, 0.1);
    const yolAgi = sec.yolAgi ?? ctx?.yolAgi;
    if (yolAgi && (yolAgi.surum ?? 0) !== agSurum && yolAgi.ilceVar !== false) {
      agKur();
    }
    if (!kenarSayisi) return;

    const zemin = sec.zemin ?? ctx?.zemin ?? ctx?.d?.zemin;
    const surus = ctx?.d?.surus ?? null;
    const arazi = ctx?.arazi?.surus ?? null; // ctx.arazi kipin kendisi; yeri ve hızı surus'ta (eskiden 4x4 kamyonların içinden geçiyordu)
    const kipAd = ctx?.kip?.aktifAd ?? 'arac';

    // Oyuncu/kamera konumu ve bakış yönü
    let ox = 0, oz = 0, kamFx = null, kamFz = null;
    if (kamera?.position && Number.isFinite(kamera.position.x)) {
      ox = kamera.position.x; oz = kamera.position.z;
      if (typeof kamera.getWorldDirection === 'function') {
        kamera.getWorldDirection(_kamIleri);
        const l = Math.hypot(_kamIleri.x, _kamIleri.z) || 1;
        kamFx = _kamIleri.x / l; kamFz = _kamIleri.z / l;
      }
    } else if (surus) {
      ox = surus.x; oz = surus.z;
    }

    // Aktif oyuncu aracı (çarpışma ve yol verme için)
    const oyuncuArac = (kipAd === 'arazi' && arazi) ? arazi : (kipAd === 'arac' && surus ? surus : null);
    const oyuncuX = oyuncuArac ? oyuncuArac.x : ox;
    const oyuncuZ = oyuncuArac ? oyuncuArac.z : oz;

    // Doğum kontrolü (görüş dışında 400–2000 m; seyrek kontrol → 0,02 ms)
    dogumBekle -= dtC;
    if (dogumBekle <= 0 && aktifler.length < maksAktif) {
      dogumBekle = aktifler.length < Math.min(4, maksAktif) ? 0.08 : 0.35;
      yeniModel = false;
      aracDogur(ox, oz, kamFx, kamFz, zemin, DOGUM_MIN, DOGUM_MAX);
      // telefon: yeni model kurmak iPhone'da 50–200 ms; açılışta 4 model 0,08 sn arayla üst üste donduruyordu. Doğum 400 m+
      // uzakta, acele yok: model kurulan doğumdan sonra en az 1 sn (havuzdan gelen araç eskisi gibi hızlı doğar)
      if (mobil && yeniModel) dogumBekle = Math.max(dogumBekle, 1);
    }

    const geceAcik = geceOku() > 0.2;

    for (let i = aktifler.length - 1; i >= 0; i--) {
      const a = aktifler[i];
      if (a.darbeBekle > 0) a.darbeBekle -= dtC;
      if (a.kornaBekle > 0) a.kornaBekle -= dtC;

      const mesKam = Math.hypot(a.x - ox, a.z - oz);
      if (mesKam > SILME_MES || !a.kenar) {
        aracSil(i);
        continue;
      }

      const uzak = mesKam > 150;
      const ayrintiliKare = !uzak || ((++a.uzakSay & 3) === 0);
      const k = a.kenar;

      // Önde başka araç veya oyuncu kontrolü (150 m dışında yalnız seyrek karelerde)
      let onEngelHiz = -1;
      if (ayrintiliKare) {
        const guv = a.olcu.mesafe;
        // Oyuncu kontrolü (ön şeritteyse güvenli mesafede yavaşla / dur)
        const oex = oyuncuX - a.x, oez = oyuncuZ - a.z;
        const oIleri = oex * k.fx + oez * k.fz;
        const oYanI = oex * (-k.fz) + oez * k.fx, oYan = Math.abs(oYanI);
        // sollama: önümdeki belirgin yavaş ve sol şerit boşsa sola geç; sağ boşalınca dön
        let onYavas = false, solDolu = false, sagDolu = false;
        const seritBak = (il, yan, hiz, boy) => { // yan: bana göre sağa uzaklık
          const o = a.o + yan, pay = a.olcu.yariBoy + boy; if (o < -4.6 || o > 3.6) return; // başka kol ya da banket
          const soldaki = Math.abs(o - (k.serit - SOL_SERIT)) < 1.75, sagdaki = Math.abs(o - k.serit) < 1.75;
          if (soldaki && il > -pay - 16 && il < pay + 24) solDolu = true;
          if (sagdaki && il > -pay - 6 && il < pay + 34) sagDolu = true;
          if (il > 1 && il < pay + 48 && sagdaki && hiz < a.hedefHiz - 2.2) onYavas = true;
        };
        if (k.sollar && oyuncuArac) seritBak(oIleri, oYanI, Math.abs(oyuncuArac.hiz ?? 0), 2.3);
        if (oIleri > a.olcu.yariBoy * 0.6 && oIleri < guv + a.olcu.yariBoy && oYan < a.olcu.yariEn + 1.2) { // karşı şeritten geçene durmaz
          onEngelHiz = 0;
        }
        // Öndeki kır trafik araçları (aynı şerit/yön)
        for (let j = 0; j < aktifler.length; j++) {
          if (i === j) continue;
          const b = aktifler[j];
          if (!b.kenar) continue;
          if (k.fx * b.kenar.fx + k.fz * b.kenar.fz < 0.5) continue; // karşı şeridi etkileme
          const ex = b.x - a.x, ez = b.z - a.z;
          const il = ex * k.fx + ez * k.fz;
          if (k.sollar) seritBak(il, ex * (-k.fz) + ez * k.fx, b.hiz, b.olcu.yariBoy);
          const minMes = a.olcu.yariBoy + b.olcu.yariBoy + guv * 0.65;
          if (il > 1 && il < minMes) {
            const yan = Math.abs(ex * (-k.fz) + ez * k.fx);
            if (yan < a.olcu.yariEn + b.olcu.yariEn + (k.sollar ? 0.3 : 0.9)) { // yan şeritteki tır (3,4 m) önümde sayılmaz
              const lim = il < a.olcu.yariBoy + b.olcu.yariBoy + 5 ? 0 : Math.min(b.hiz * 0.95, a.hedefHiz);
              if (onEngelHiz < 0 || lim < onEngelHiz) onEngelHiz = lim;
            }
          }
        }
        a.hedefHiz = hedefHizHesapla(a, zemin);
        if (!k.sollar) a.sol = 0;
        else if (!a.sol) { if (onYavas && !solDolu) { a.sol = 1; a.solSure = 0; } }
        else if (a.solSure > 2.5 && !sagDolu) a.sol = 0;
        if (a.sol && onEngelHiz === 0 && !solDolu && Math.abs(a.o - k.serit) < SOL_SERIT - 0.6 && oIleri > a.olcu.yariBoy + 7) onEngelHiz = 4; // duran aracın arkasında kalmaz: yavaşça sola çıkar
      }
      a.solSure += dtC;

      // Uzun süre önü kapalı tır korna çalsın (yakındaysa)
      if (onEngelHiz === 0 && mesKam < 60 && a.tur === 'tir') {
        a.engelSure += dtC;
        if (a.engelSure > 2.4 && a.kornaBekle <= 0) {
          tirKornasiCal(mesKam, ctx?.ses);
          a.kornaBekle = 9.0;
          a.engelSure = 0;
        }
      } else {
        a.engelSure = 0;
      }

      const serbestHiz = a.sol ? a.hedefHiz * 1.08 : a.hedefHiz, hedef = onEngelHiz >= 0 ? Math.min(a.hedefHiz, onEngelHiz) : serbestHiz;
      const ivme = hedef < a.hiz ? (a.olcu.agir ? 3.8 : 6.0) : (a.olcu.agir ? 1.3 : 2.4);
      a.hiz += (hedef - a.hiz) * Math.min(1, dtC * ivme);
      if (onEngelHiz === 0 && a.hiz < 0.12) a.hiz = 0;
      a.fren = onEngelHiz >= 0 && a.hiz > hedef + 0.8;

      // Yol boyunca ilerle + kavşakta yön seç (çıkmazda geri dönmek yerine silinip yeniden doğar)
      if (a.hiz > 0.02) {
        a.t += (a.hiz * dtC) / k.L;
        if (a.t >= 1) {
          const kalan = (a.t - 1) * k.L;
          const sonraki = a.sonrakiKenar ?? sonrakiKenarSec(k, a.tur);
          if (!sonraki) {
            aracSil(i);
            continue;
          }
          a.kenar = sonraki;
          a.sonrakiKenar = sonrakiKenarSec(sonraki, a.tur);
          a.t = Math.min(0.95, kalan / sonraki.L);
        }
      }

      const nk = a.kenar;
      const oHedef = nk.serit - (nk.sollar && a.sol ? SOL_SERIT : 0), oEn = Math.min(1.3, 0.25 + a.hiz * 0.1) * dtC, oFark = nk.sollar || k.sollar ? Math.max(-oEn, Math.min(oEn, oHedef - a.o)) : oHedef - a.o;
      a.o += oFark; const yanAci = Math.atan2(oFark / dtC, Math.max(3, a.hiz)); // şerit değiştirirken burun hafifçe döner
      a.x = nk.ax + (nk.bx - nk.ax) * a.t - nk.fz * a.o;
      a.z = nk.az + (nk.bz - nk.az) * a.t + nk.fx * a.o;

      // Görünürlük + 3B konum/eğim/ışıklar (150 m dışında seyrek güncellenir)
      const gorunur = mesKam <= gorMes;
      a.grup.visible = gorunur;
      if (gorunur && ayrintiliKare) {
        const hedefYon = Math.atan2(nk.fx, nk.fz) - (nk.sollar ? yanAci : 0);
        let df = hedefYon - a.yon;
        df = Math.atan2(Math.sin(df), Math.cos(df));
        a.yon += df * Math.min(1, dtC * (uzak ? 14 : 6.5));

        const [zOn, zArka, iz, orta] = AKS[a.tur] ?? AKS.sedan; aracOturt(gorunenYuzey(zemin), a.x, a.z, a.yon, zOn, zArka, iz, _o, orta); a.y = _o.y; a.egim = _o.egim;

        a.grup.position.set(a.x, a.y, a.z);
        a.grup.rotation.set(-a.egim, a.yon, _o.yatis);

        const far = geceAcik ? 1 : 0;
        const stop = !!a.fren;
        if (a._sonFar !== far || a._sonFren !== stop) {
          a._sonFar = far;
          a._sonFren = stop;
          a.model.lambalar?.({ far, stop, geri: false, sinyal: 0, sinyalYanik: false, ic: false });
        }
      } else if (gorunur) {
        a.grup.position.set(a.x, a.y, a.z);
      }

      // Oyuncu aracıyla çarpışma (150 m içinde; ağır tır/otobüs itilmez!)
      if (!uzak && oyuncuArac && mesKam < a.olcu.yariBoy + 5.0) {
        const c = kutuCakisma(oyuncuArac.x, oyuncuArac.z, oyuncuArac.yon ?? 0, oyuncuArac.oz?.yariEn ?? 0.85, oyuncuArac.oz?.burun ?? 2.15, a.x, a.z, Math.atan2(nk.fx, nk.fz), a.olcu.yariEn, a.olcu.yariBoy);
        if (kilitMi(a, c, oyuncuArac.hiz ?? 0, dtC)) { aracSil(i); continue; } // trafik.js'teki gibi: birbirini kilitlediler, bu araç kalkar
        if (c) {
          oyuncuArac.x += c.nx * c.d; oyuncuArac.z += c.nz * c.d;
          const itis = Math.sin(oyuncuArac.yon ?? 0) * c.nx + Math.cos(oyuncuArac.yon ?? 0) * c.nz, onden = Math.abs(itis); // onden 1: burun buruna, 0: yan yana sürtünme
          const carpHiz = Math.abs(oyuncuArac.hiz ?? 0);
          if (carpHiz > 4.0 && a.darbeBekle <= 0) {
            darbeCb?.(Math.min(3.5, (carpHiz * Math.max(0.4, onden)) / 4.5));
            a.darbeBekle = 1.2;
          }
          if (typeof oyuncuArac.hiz === 'number' && (onden <= 0.4 || itis * oyuncuArac.hiz < 0)) oyuncuArac.hiz *= onden > 0.4 ? 0.15 : Math.exp(-2 * dtC); // araçtan uzaklaşırken frenlenmez
          if (typeof oyuncuArac.yanalHiz === 'number') oyuncuArac.yanalHiz = 0;
          // Ağır tır/otobüs itilmez, yalnız hafifçe fren yapar
          a.hiz = a.olcu.agir ? Math.max(0, a.hiz * 0.4) : 0;
        }
      } else if (a.dayali) a.dayali = 0;
    }
  }

  // R ile yola dönülen yerdeki araçlar kalkar (yola-don.js)
  function uzaklas(x, z) { for (let i = aktifler.length - 1; i >= 0; i--) if (uzaklasir(aktifler[i], x, z, aktifler[i].olcu.yariBoy)) aracSil(i); }

  function sayi() {
    return aktifler.length;
  }

  function durum() {
    const turler = {};
    let toplamCizim = 0;
    for (const a of aktifler) {
      turler[a.tur] = (turler[a.tur] || 0) + 1;
      if (a.grup.visible) a.grup.traverseVisible((o) => { if (o.isMesh) toplamCizim++; });
    }
    return {
      aktif: aktifler.length,
      maksAktif,
      kenarSayisi,
      turler,
      toplamCizim,
      araclar: aktifler.map((a) => ({
        tur: a.tur,
        sinif: a.kenar?.sinif ?? null,
        hizKmh: Math.round(a.hiz * 3.6),
        serit: a.o, tek: !!a.kenar?.sollar, solda: !!a.sol,
        x: Math.round(a.x),
        z: Math.round(a.z),
      })),
    };
  }

  function dispose() {
    engelSil();
    aktifler.length = 0;
    for (const liste of havuz.values()) {
      for (const s of liste) {
        grup.remove(s.grup);
        s.grup.traverse((o) => {
          if (o.isMesh) {
            o.geometry?.dispose();
            o.material?.dispose?.();
          }
        });
      }
    }
    havuz.clear();
    if (grup.parent) grup.parent.remove(grup);
  }

  return {
    grup,
    guncelle,
    dispose,
    sayi,
    uzaklas,
    araclar: aktifler,
    durum,
  };
}
