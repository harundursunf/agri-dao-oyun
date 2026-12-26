// Taksicilik: eski taksiyle (sedan, baştan oyuncunun) ya da yeni taksiyle (ctx.d.araba.tur === 'taksi'; 'arac' kipi) kasabada kaldırımda el kaldıran müşterileri al,
// istedikleri yere götür. Hedefler gerçek veriden: yerler.json'daki adlı yerler (otel, eczane, market, lokanta, resmî daireler…;
// adı yoksa türü: "Cami", "Eczane") ya da yakın bir köy (koyler.js). Taksimetre: açılış + km; varınca ücret ve bahşiş
// (sürüş memnuniyeti). Serbestken tepe lambası yanar. Rota mini haritada (ctx.yolAgi; oyunUi.etkinRota üzerinden).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { karakterOlustur } from './karakter.js';
import { TL, KM, yonAdi, kartKur, dugme, isaretKur, rotaTakipKur, memnuniyetKur, odeme } from './meslek-ortak.js';

// Taksi işi iki araçla yapılır: başlangıçtaki eski taksi (sedan) ve sonradan alınan yeni taksi ('taksi'): yeni olan daha çok kazandırır
const TAKSI_ARACLARI = {
  sedan: { ad: 'Eski taksi', acilis: 30, kmUcret: 26 }, // yeni taksinin ~%65'i
  taksi: { ad: 'Taksi', acilis: 45, kmUcret: 40 }, // ₺ (oyun içi)
};
const TUR_AD = {
  'hizmet:place_of_worship': 'Cami', 'hizmet:pharmacy': 'Eczane', 'hizmet:bus_station': 'Otobüs durağı', 'hizmet:fuel': 'Akaryakıt istasyonu',
  'hizmet:restaurant': 'Lokanta', 'hizmet:cafe': 'Kafe', 'hizmet:school': 'Okul', 'hizmet:post_office': 'PTT', 'hizmet:townhall': 'Belediye',
  'hizmet:courthouse': 'Adliye', 'hizmet:university': 'Yüksekokul', 'turizm:hotel': 'Otel', 'turizm:attraction': 'Gezilecek yer',
  'dukkan:supermarket': 'Market', 'dukkan:convenience': 'Bakkal', 'dukkan:department_store': 'Mağaza',
};

const yonde = (dx, dz) => { const y = yonAdi(dx, dz); return y + (/[ıu]$/.test(y) ? 'da' : 'de'); }; // doğuda, batıda; kuzeyde, güneyde
export function taksiKur(ctx, { sehir, yerler = [], bildir = () => {} } = {}) {
  const { sahne, zemin, d } = ctx, mobil = !!AYAR.mobil, s = d.surus;
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const kasabada = (x, z) => zemin.yakin.icinde(x, z, 30);

  // ---- hedef yerler (veriden) ----
  const yerListe = yerler.filter((y) => TUR_AD[y.tur] && Number.isFinite(y.x)).map((y) => ({ x: y.x, z: y.z, ad: y.ad?.trim() || TUR_AD[y.tur], tur: y.tur }));
  // ---- müşteri yerleri: kasaba yollarının kaldırımı ----
  const yollar = (sehir?.yollar ?? []).filter((y) => ['ana', 'ara', 'sokak', 'servis'].includes(y.s) && y.p?.length >= 4 && !y.k);
  function kaldirimNoktasi(px, pz) { // oyuncunun 90–420 m çevresinde rastgele bir kaldırım noktası ve aracın duracağı şerit
    for (let deneme = 0; deneme < 60; deneme++) {
      const y = yollar[Math.floor(Math.random() * yollar.length)]; if (!y) return null;
      const i = Math.floor(Math.random() * (y.p.length / 2 - 1)) * 2;
      const ax = y.p[i], az = y.p[i + 1], bx = y.p[i + 2], bz = y.p[i + 3], L = Math.hypot(bx - ax, bz - az);
      if (L < 8) continue;
      const t = 0.2 + Math.random() * 0.6, x = ax + (bx - ax) * t, z = az + (bz - az) * t, dd = Math.hypot(x - px, z - pz);
      if (dd < 90 || dd > 420) continue;
      const tx = (bx - ax) / L, tz = (bz - az) / L, yan = Math.random() < 0.5 ? 1 : -1, nx = -tz * yan, nz = tx * yan;
      const kx = x + nx * (y.g / 2 + 1.7), kz = z + nz * (y.g / 2 + 1.7);
      if (d.dizin.icinde(kx, kz) || zemin.yolUstunde?.(kx, kz) || !kasabada(kx, kz)) continue;
      return { x: kx, z: kz, dur: { x: x + nx * Math.max(0.8, y.g / 2 - 1.3), z: z + nz * Math.max(0.8, y.g / 2 - 1.3) }, yon: Math.atan2(-nx, -nz) };
    }
    return null;
  }

  // ---- müşteriler (karakter.js; az ve sade) ----
  const grup = new THREE.Group(); grup.name = 'taksi_musteri'; sahne.add(grup);
  const MAX_MUSTERI = mobil ? 1 : 2;
  const musteriler = []; // { k, x, z, dur, yon, halka, durum: 'bekliyor'|'biniyor'|'arabada'|'iniyor', hx, hz }
  const halkaM = new THREE.MeshBasicMaterial({ color: '#f5c542', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide });
  const halkaG = new THREE.RingGeometry(0.75, 1.0, 24).rotateX(-Math.PI / 2);
  let tohumSay = 0;
  function musteriYarat(yer) {
    const k = karakterOlustur(9100 + (tohumSay++ % 40) * 17, { giyim: Math.random() < 0.85 ? 'kasaba' : 'turist', mobil });
    k.grup.position.set(yer.x, zemin.y(yer.x, yer.z), yer.z); k.grup.rotation.y = yer.yon; grup.add(k.grup);
    const halka = new THREE.Mesh(halkaG, halkaM); halka.position.set(yer.x, zemin.y(yer.x, yer.z) + 0.08, yer.z); grup.add(halka);
    const m = { k, ...yer, halka, durum: 'bekliyor' };
    musteriler.push(m); return m;
  }
  function musteriSil(m) { grup.remove(m.k.grup); grup.remove(m.halka); m.k.grup.traverse((o) => { if (o.isMesh || o.isSkinnedMesh) o.geometry?.dispose(); o.skeleton?.dispose(); }); const i = musteriler.indexOf(m); if (i >= 0) musteriler.splice(i, 1); }

  // ---- arayüz, işaret, rota, memnuniyet ----
  const kart = kartKur('taksiKart', (e) => { if (e === 'birak') birak('Sefer bırakıldı'); });
  const isaret = isaretKur(sahne, { renk: '#f5c542', ad: 'taksi_hedef' });
  const rota = rotaTakipKur(ctx, { mobil });
  const mem = memnuniyetKur();
  let sefer = null, ozet = null, ozetSure = 0, yeniMusteriBekle = 1.5, aktifti = false, kipDisiSure = 0, uyariSure = 0;
  let vardiya = false; // taksi durağındaki iş tahtasından (is-noktasi.js) "Başla" ile açılır; taksiden inip başka araca geçince kapanır

  const kapiNoktasi = () => { const fx = Math.sin(s.yon), fz = Math.cos(s.yon), rx = -fz, rz = fx; return { x: s.x + rx * 1.25 - fx * 0.3, z: s.z + rz * 1.25 - fz * 0.3 }; }; // sağ arka kapı (Türkiye: yolcu sağdan)
  function hedefSec(px, pz) {
    if (Math.random() < 0.25 && ctx.koyler?.liste?.length) { // yakın bir köy
      const koyler = ctx.koyler.liste.filter((k) => { const dd = Math.hypot(k.x - px, k.z - pz); return dd > 2500 && dd < 9000; });
      if (koyler.length) { const k = koyler[Math.floor(Math.random() * koyler.length)], p = k.durak(); return { x: p.x, z: p.z, yerX: p.x, yerZ: p.z, ad: `${k.ad} köyü`, koy: true }; }
    }
    const aday = yerListe.filter((y) => { const dd = Math.hypot(y.x - px, y.z - pz); return dd > 350 && dd < 6000; });
    if (!aday.length) return null;
    const y = aday[Math.floor(Math.random() * aday.length)];
    const yol = ctx.yolAgi?.enYakinYol?.(y.x, y.z, 150);
    return { x: yol?.x ?? y.x, z: yol?.z ?? y.z, yerX: y.x, yerZ: y.z, ad: y.ad, koy: false };
  }
  function seferBaslat(m) {
    const h = hedefSec(s.x, s.z);
    if (!h) { bildir('Yolcu: "Vazgeçtim"'); musteriSil(m); return; }
    sefer = { musteri: m, hedef: h, mesafe: 0, memnuniyet: 100, baslangic: performance.now() };
    m.durum = 'arabada'; m.k.grup.visible = false; m.halka.visible = false;
    rota.temizle();
    bildir(`Yolcu bindi · Hedef: ${h.ad}`);
  }
  const tarife = () => TAKSI_ARACLARI[d.araba?.tur] ?? TAKSI_ARACLARI.taksi;
  const taksimetre = () => { const t = tarife(); return t.acilis + t.kmUcret * (sefer?.mesafe ?? 0) / 1000; };
  function birak(neden) {
    if (sefer) { const m = sefer.musteri; musteriSil(m); }
    sefer = null; rota.temizle(); isaret.gizle(); kart.gizle();
    if (neden) bildir(neden);
  }
  function seferBitir() {
    const m = sefer.musteri, o = odeme(taksimetre(), sefer.memnuniyet);
    ctx.ekonomi?.kazan(o.toplam, 'taksi');
    ozet = { hedef: sefer.hedef.ad, toplam: o.toplam, bahsis: o.bahsis, km: sefer.mesafe, mem: Math.round(sefer.memnuniyet), dk: Math.max(1, Math.round((performance.now() - sefer.baslangic) / 60000)) };
    ozetSure = 7;
    // yolcu iner, yere yürür
    const kp = kapiNoktasi();
    m.durum = 'iniyor'; m.x = kp.x; m.z = kp.z; m.k.grup.visible = true; m.hx = sefer.hedef.koy ? kp.x + Math.sin(s.yon + 1.6) * 7 : sefer.hedef.yerX; m.hz = sefer.hedef.koy ? kp.z + Math.cos(s.yon + 1.6) * 7 : sefer.hedef.yerZ;
    if (Math.hypot(m.hx - m.x, m.hz - m.z) > 25) { m.hx = m.x + (m.hx - m.x) * 25 / Math.hypot(m.hx - m.x, m.hz - m.z); m.hz = m.z + (m.hz - m.z) * 25 / Math.hypot(m.hx - m.x, m.hz - m.z); }
    bildir(`Ücret ${TL(o.toplam)}${o.bahsis ? ` (bahşiş ${TL(o.bahsis)})` : ''}${o.kesinti ? ` · kesinti ${TL(o.kesinti)}` : ''}`);
    sefer = null; rota.temizle(); isaret.gizle(); yeniMusteriBekle = 4;
  }

  // tepe lambası: serbestken yanar (lamba kanalı PLAKA/taksi; araclar-modeller.js lambalar)
  let sarili = null;
  function lambaSar(model) {
    if (!model?.lambalar || sarili === model) return;
    const orj = model.lambalar; sarili = model;
    model.lambalar = (durum = {}) => orj.call(model, { ...durum, taksi: aktifti && !sefer });
  }

  function guncelle(dt) {
    const araba = d.araba, taksideyim = !!TAKSI_ARACLARI[araba?.tur], surulen = ctx.kip.aktifAd === 'arac';
    if (taksideyim) lambaSar(araba.model);
    if (surulen && !taksideyim) vardiya = false; // taksiden başka bir aracı sürmeye başlayınca vardiya biter
    const aktif = taksideyim && surulen && vardiya;
    if (aktif !== aktifti) { aktifti = aktif; if (aktif) bildir(`${tarife().ad}: SERBEST · kaldırımda el kaldıran müşterileri al (sarı halka)`); }
    // taksi değişti ya da uzun süre araç dışı: sefer biter
    if (sefer && !taksideyim) birak('Yolcu indi (taksi değişti)');
    if (!taksideyim && ozetSure > 0) { ozetSure = 0; ozet = null; kart.gizle(); } // başka araca geçildi: özet kartı öbür mesleğin kartını örtmesin
    if (sefer && !surulen) { kipDisiSure += dt; if (kipDisiSure > 90) birak('Yolcu beklemekten sıkıldı ve indi'); } else kipDisiSure = 0;
    // müşteri canlandırma ve yürüyüş (her durumda)
    for (const m of [...musteriler]) {
      if (m.durum === 'arabada') continue;
      const dd = Math.hypot(m.x - s.x, m.z - s.z);
      if (m.durum === 'bekliyor') {
        if (!aktif && !sefer && dd > 200) { musteriSil(m); continue; }
        if (dd > 650) { musteriSil(m); continue; }
        if (dd < 140) m.k.animasyon(dt, { hiz: 0, elSalla: aktif && !sefer });
        m.halka.visible = aktif && !sefer;
        // durdu ve yakın: müşteri kapıya yürür
        if (aktif && !sefer && dd < 11 && Math.abs(s.hiz) < 1.2 && !musteriler.some((q) => q.durum === 'biniyor')) { m.durum = 'biniyor'; m.halka.visible = false; }
        continue;
      }
      if (m.durum === 'biniyor' && (!aktif || sefer || Math.abs(s.hiz) > 2.5)) { m.durum = 'bekliyor'; continue; } // vardiya kapandı, taksiden inildi, koltuk doldu ya da araç kaçtı
      const hedefP = m.durum === 'biniyor' ? kapiNoktasi() : { x: m.hx, z: m.hz };
      const dx = hedefP.x - m.x, dz = hedefP.z - m.z, L = Math.hypot(dx, dz);
      if (L < 0.45) { if (m.durum === 'biniyor') seferBaslat(m); else musteriSil(m); continue; }
      const adim = Math.min(L, 1.45 * dt); m.x += (dx / L) * adim; m.z += (dz / L) * adim;
      m.k.grup.position.set(m.x, zemin.y(m.x, m.z), m.z); m.k.grup.rotation.y = Math.atan2(dx, dz);
      m.k.animasyon(dt, { hiz: 1.45 });
    }
    if (!aktif && !sefer) { if (!ozetSure) kart.gizle(); }
    if (ozetSure > 0) {
      ozetSure -= dt;
      if (ozet) kart.yaz(`<b style="color:#ffe7a8">Taksi · sefer tamam</b> → ${ozet.hedef}<br>${KM(ozet.km)} · ${TL(ozet.toplam)}${ozet.bahsis ? ` (bahşiş ${TL(ozet.bahsis)})` : ''} · memnuniyet %${ozet.mem}`);
      if (ozetSure <= 0) { ozetSure = 0; ozet = null; }
      if (!aktif) return;
    }
    if (!aktif && !sefer) return;
    if (sefer) {
      sefer.mesafe += Math.abs(s.hiz) * dt;
      const h = sefer.hedef, r = mem.guncelle(dt, s, sefer.memnuniyet, { kasabada: kasabada(s.x, s.z), koyde: !kasabada(s.x, s.z) && zemin.izgara?.(s.x, s.z)?.ad === 'koy' });
      sefer.memnuniyet = r.m; if (r.uyari) bildir(r.uyari);
      rota.guncelle(dt, s.x, s.z, h.x, h.z);
      isaret.goster(h.x, yuzey(h.x, h.z), h.z); isaret.nabiz(dt);
      const kalan = Math.hypot(h.x - s.x, h.z - s.z);
      if (surulen && kalan < 14 && Math.abs(s.hiz) < 1.2) { seferBitir(); return; }
      if (ozetSure <= 0) kart.yaz(`<b style="color:#ffe7a8">Taksi</b> · Yolcu → <b>${h.ad}</b> · ${KM(rota.kalan() || kalan)}<br>Taksimetre <b>${TL(taksimetre())}</b> · memnuniyet %${Math.round(sefer.memnuniyet)} ${dugme('birak', 'Bırak')}`);
      return;
    }
    // serbest: müşteri yarat, en yakınını göster
    yeniMusteriBekle -= dt;
    const bekleyen = musteriler.filter((m) => m.durum === 'bekliyor');
    if (bekleyen.length < MAX_MUSTERI && yeniMusteriBekle <= 0 && kasabada(s.x, s.z)) { const yer = kaldirimNoktasi(s.x, s.z); if (yer) musteriYarat(yer); yeniMusteriBekle = 2.5; }
    const en = bekleyen.reduce((a, m) => (!a || Math.hypot(m.x - s.x, m.z - s.z) < Math.hypot(a.x - s.x, a.z - s.z) ? m : a), null);
    if (en) rota.guncelle(dt, s.x, s.z, en.dur.x, en.dur.z); else rota.temizle();
    isaret.gizle();
    if (ozetSure <= 0) {
      uyariSure -= dt;
      kart.yaz(en
        ? `<b style="color:#ffe7a8">Taksi · SERBEST</b><br>Müşteri ${KM(Math.hypot(en.x - s.x, en.z - s.z))} ${yonde(en.x - s.x, en.z - s.z)}, el kaldırıyor (sarı halka): yanında dur`
        : `<b style="color:#ffe7a8">Taksi · SERBEST</b><br>${kasabada(s.x, s.z) ? 'Müşteri aranıyor…' : 'Müşteriler kasabada: çarşıya dön'}`);
    }
  }

  return {
    guncelle,
    rota: () => (aktifti || sefer ? rota.noktalar : null),
    birak: () => birak(null),
    vardiyaAc() { vardiya = true; yeniMusteriBekle = 1.5; },
    vardiyaKapat() { vardiya = false; },
    // deneme kancaları (araclar/meslek-dene.mjs)
    durum: () => ({ vardiya, aktif: aktifti, sefer: sefer ? { hedef: sefer.hedef, mesafe: Math.round(sefer.mesafe), taksimetre: Math.round(taksimetre()), memnuniyet: Math.round(sefer.memnuniyet) } : null, musteri: musteriler.map((m) => ({ x: m.x, z: m.z, dur: m.dur, durum: m.durum })), ozet }),
    musteriYanina() { // aracın 6 m yakınına bekleyen bir müşteri koy (deneme)
      const fx = Math.sin(s.yon), fz = Math.cos(s.yon), rx = -fz, rz = fx;
      return musteriYarat({ x: s.x + rx * 4.5 + fx * 3, z: s.z + rz * 4.5 + fz * 3, dur: { x: s.x, z: s.z }, yon: s.yon }) && true;
    },
  };
}
