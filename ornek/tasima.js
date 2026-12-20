// Kamyonetle ürün taşıma: garajdaki kamyonet ya da panelvanla ('arac' kipi) köydeki bir evden ürünü (çuval, güğüm, balya)
// al, kasabadaki bir dükkâna (veriden adlı market; yoksa çarşı) götür. Yük kasada görünür, aracı ağırlaştırır; toprak ve
// çamurda sert sarsıntıda bir kısmı düşer, ücret kalan yüke göre. İş teklifleri üst kartta (1/2/3 ya da düğme).
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { TL, KM, kartKur, dugme, isaretKur, rotaTakipKur } from './meslek-ortak.js';

const URUNLER = [
  { ad: 'patates çuvalı', kisa: 'patates', renk: '#a3865a', boy: [0.5, 0.34, 0.78], kg: 50, adet: [10, 18] },
  { ad: 'buğday çuvalı', kisa: 'buğday', renk: '#d6c69a', boy: [0.5, 0.34, 0.78], kg: 50, adet: [10, 18] },
  { ad: 'süt güğümü', kisa: 'süt', renk: '#bfc4c9', boy: [0.36, 0.62, 0.36], kg: 40, adet: [8, 15], silindir: true },
  { ad: 'saman balyası', kisa: 'saman', renk: '#c9b26a', boy: [0.5, 0.42, 0.85], kg: 25, adet: [10, 18] },
];
const ARACLAR = new Set(['kamyonet', 'panelvan']);
const CARSI = { x: -3950, z: -2880, ad: 'Doğubayazıt çarşısı' };
const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function tasimaKur(ctx, { yerler = [], bildir = () => {} } = {}) {
  const { sahne, zemin, d, girdi } = ctx, mobil = !!AYAR.mobil, s = d.surus;
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const teslimYerleri = yerler.filter((y) => /^dukkan:(supermarket|convenience|department_store)$/.test(y.tur) && y.ad?.trim()).map((y) => ({ x: y.x, z: y.z, ad: y.ad.trim() }));

  // ---- teklifler ----
  function evNoktasi(b) { // evin yola en yakın kenarı (kapı) ve o yolun üstündeki duruş noktası (sofor.js ile aynı yöntem)
    const p = b.p; let cx = 0, cz = 0; for (const q of p) { cx += q[0]; cz += q[1]; } cx /= p.length; cz /= p.length;
    let en = null;
    for (let i = 0; i < p.length; i++) {
      const [ax, az] = p[i], [bx, bz] = p[(i + 1) % p.length], mx = (ax + bx) / 2, mz = (az + bz) / 2;
      let dx = mx - cx, dz = mz - cz; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
      const kx = mx + dx * 1.6, kz = mz + dz * 1.6, q = ctx.koyler.yolBul(kx, kz, 22);
      if (q && (!en || q.d < en.q.d)) en = { kx, kz, q, dx, dz };
    }
    if (!en) return null;
    const sg = en.q.s, ex = sg.bx - sg.ax, ez = sg.bz - sg.az;
    return { kapi: { x: en.kx, z: en.kz }, dis: { x: en.dx, z: en.dz }, dur: { x: sg.ax + ex * en.q.t, z: sg.az + ez * en.q.t } };
  }
  function teslimYeri(px, pz) {
    const liste = teslimYerleri.length ? teslimYerleri : [CARSI];
    const y = liste[Math.floor(Math.random() * liste.length)];
    const yol = ctx.yolAgi?.enYakinYol?.(y.x, y.z, 150);
    return { x: yol?.x ?? y.x, z: yol?.z ?? y.z, yerX: y.x, yerZ: y.z, ad: y.ad };
  }
  function teklifUret(px, pz, adet = 3, oncelik = null) {
    const K = ctx.koyler; if (!K?.koyler) return [];
    const koyler = K.koyler.filter((k) => k.ad && k.binalar.length >= 20 && Math.hypot(k.x - px, k.z - pz) < 15000 && Math.hypot(k.x - px, k.z - pz) > 1200);
    const sonuc = [];
    for (let deneme = 0; sonuc.length < adet && deneme < 40; deneme++) {
      const k = deneme === 0 && oncelik ? K.koyler.find((q) => q.id === oncelik && q.binalar.length >= 3) ?? koyler[Math.floor(Math.random() * koyler.length)] : koyler[Math.floor(Math.random() * koyler.length)]; // iş tahtasının köyü ilk teklif
      if (!k || sonuc.some((t) => t.koy.id === k.id)) continue;
      const evler = k.binalar.map((b, i) => ({ b, i })).filter(({ b }) => b.tur === 'ev' && b.p.length >= 3);
      let ev = null;
      for (let j = 0; j < 12 && !ev; j++) { const e = evler[Math.floor(Math.random() * evler.length)]; const n = e && evNoktasi(e.b); if (n) ev = { ...n, no: e.i + 1 }; }
      if (!ev) continue;
      const urun = URUNLER[Math.floor(Math.random() * URUNLER.length)], say = rnd(urun.adet[0], urun.adet[1]), kg = say * urun.kg;
      const teslim = teslimYeri(px, pz);
      const km = (Math.hypot(ev.dur.x - teslim.x, ev.dur.z - teslim.z) * 1.3) / 1000;
      const ucret = Math.round((150 + 42 * km + kg * 0.12) / 5) * 5;
      sonuc.push({ koy: { id: k.id, ad: k.ad }, ev, urun, say, kg, teslim, km, ucret });
    }
    return sonuc;
  }

  // ---- yük görünüşü: evin önünde yığın; yüklenince kasada (kamyonet) ----
  const geoKutu = new THREE.BoxGeometry(1, 1, 1), geoSil = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const yukM = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const _o = new THREE.Object3D();
  function yigin(urun, say) {
    const m = new THREE.InstancedMesh(urun.silindir ? geoSil : geoKutu, yukM, say);
    m.castShadow = !mobil; m.receiveShadow = true; m.frustumCulled = false;
    const c = new THREE.Color(urun.renk);
    for (let i = 0; i < say; i++) m.setColorAt(i, c.clone().multiplyScalar(0.88 + ((i * 37) % 10) / 40));
    return m;
  }
  function yiginDiz(m, urun, say, yer) { // yer(i) → [x, y, z, donus]: i. parçanın yeri
    const [bx, by, bz] = urun.boy;
    for (let i = 0; i < m.count; i++) {
      if (i >= say) { _o.scale.set(0, 0, 0); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix); continue; }
      const [x, y, z, r] = yer(i); _o.position.set(x, y + by / 2, z); _o.rotation.set(0, r, 0); _o.scale.set(bx, by, bz); _o.updateMatrix(); m.setMatrixAt(i, _o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }
  const kasaYeri = (urun) => (i) => { // kamyonet kasası (araclar-modeller.js: kasa x ±0,94, taban y 0,82, z −2,42…0,16; önde sabit sandık)
    const kat = Math.floor(i / 6), j = i % 6, sut = j % 3, sira = Math.floor(j / 3);
    return [-0.56 + sut * 0.56, 0.88 + kat * (urun.boy[1] + 0.02), -1.95 + sira * 0.86, 0];
  };

  // ---- arayüz, işaret, rota ----
  const kart = kartKur('tasimaKart', (e) => { if (e === 'birak') birak('Taşıma işi bırakıldı'); else if (e.startsWith('teklif')) teklifKabul(+e.slice(6)); else if (e === 'yenile') teklifler = null; });
  const isaret = isaretKur(sahne, { renk: '#7fd46b', ad: 'tasima_hedef' });
  const rota = rotaTakipKur(ctx, { mobil });
  let teklifler = null, is = null, ozet = null, ozetSure = 0, aktifti = false;
  let isAcik = false, oncelikKoy = null; // hal ya da köy iş tahtasından (is-noktasi.js) "Başla" ile açılır; taşıma aracından inip başka araca geçince kapanır
  const dusenGrup = new THREE.Group(); dusenGrup.name = 'tasima_dusen'; sahne.add(dusenGrup);

  function teklifKabul(i) {
    const t = teklifler?.[i]; if (!t || is) return;
    const m = yigin(t.urun, t.say);
    // evin önüne yığın: kapının dışında 2 sıra
    const { kapi, dis } = t.ev, yx = -dis.z, yz = dis.x;
    yiginDiz(m, t.urun, t.say, (k) => { const kat = Math.floor(k / 8), j = k % 8, sut = j % 4, sira = Math.floor(j / 4); const x = kapi.x + dis.x * (1.4 + sira * 0.8) + yx * (sut - 1.5) * 0.62, z = kapi.z + dis.z * (1.4 + sira * 0.8) + yz * (sut - 1.5) * 0.62; return [x, zemin.y(x, z) + kat * (t.urun.boy[1] + 0.02), z, Math.atan2(yx, yz)]; });
    sahne.add(m);
    is = { ...t, asama: 'alis', yigin: m, kalan: t.say, sure: 0, baslangic: performance.now(), model: d.araba.model, oz: null, kasa: null };
    teklifler = null; rota.temizle();
    bildir(`İş alındı: ${t.koy.ad} → ${t.teslim.ad} · ${t.say} ${t.urun.ad}`);
  }
  function agirlikUygula(kg) { // yük: kütle artar, güç/kütle ve ilk ivme düşer (surus.js: guc W/kg, ilkIvme)
    if (!is.oz) is.oz = { guc: s.oz.guc, ilkIvme: s.oz.ilkIvme, agirlik: s.oz.agirlik };
    const m0 = is.oz.agirlik ?? 1850, f = m0 / (m0 + kg);
    Object.assign(s.oz, { agirlik: m0 + kg, guc: (is.oz.guc ?? 56) * f, ilkIvme: (is.oz.ilkIvme ?? 4.3) * Math.pow(f, 0.7) });
  }
  function agirlikGeri() { if (is?.oz && d.araba.model === is.model) Object.assign(s.oz, is.oz); }
  function temizle() {
    if (!is) return;
    if (is.yigin) { is.yigin.removeFromParent(); is.yigin.dispose(); }
    if (is.kasa) { is.kasa.removeFromParent(); is.kasa.dispose(); }
    for (const c of [...dusenGrup.children]) { c.removeFromParent(); c.dispose?.(); }
    agirlikGeri();
    is = null; rota.temizle(); isaret.gizle();
  }
  function birak(neden) { temizle(); if (neden) bildir(neden); }
  function yuklendi() {
    is.yigin.removeFromParent(); is.yigin.dispose(); is.yigin = null;
    if (d.araba.tur === 'kamyonet') { // kasada görünür (panelvanda kapalı kasa: içeride)
      const m = yigin(is.urun, is.say); yiginDiz(m, is.urun, is.kalan, kasaYeri(is.urun)); d.araba.grup.add(m); is.kasa = m;
    }
    agirlikUygula(is.kalan * is.urun.kg);
    is.asama = 'teslim'; is.sure = 0; rota.temizle();
    bildir(`Yüklendi: ${is.kalan} ${is.urun.ad} (${is.kalan * is.urun.kg} kg) → ${is.teslim.ad}`);
  }
  function dusur() { // sert sarsıntı: bir parça yola düşer
    if (!is || is.kalan <= Math.ceil(is.say * 0.4)) return;
    is.kalan--;
    if (is.kasa) yiginDiz(is.kasa, is.urun, is.kalan, kasaYeri(is.urun));
    agirlikUygula(is.kalan * is.urun.kg);
    const fx = Math.sin(s.yon), fz = Math.cos(s.yon), x = s.x - fx * 3.2 + (Math.random() - 0.5) * 1.5, z = s.z - fz * 3.2 + (Math.random() - 0.5) * 1.5;
    const m = yigin(is.urun, 1); yiginDiz(m, is.urun, 1, () => [x, zemin.y(x, z) - 0.05, z, Math.random() * 3]); dusenGrup.add(m);
    bildir(`Yükün bir kısmı düştü! (${is.kalan}/${is.say})`);
  }
  function teslimEt() {
    const oran = is.kalan / is.say, ucret = Math.round((is.ucret * oran) / 5) * 5;
    ctx.ekonomi?.kazan(ucret, 'tasima');
    ozet = { yer: is.teslim.ad, koy: is.koy.ad, urun: is.urun.ad, kalan: is.kalan, say: is.say, ucret, dk: Math.max(1, Math.round((performance.now() - is.baslangic) / 60000)) };
    ozetSure = 7;
    bildir(`Teslim edildi: ${TL(ucret)}${oran < 1 ? ` (${is.say - is.kalan} parça yolda düştü)` : ''}`);
    temizle();
  }

  // sarsıntı ölçümü: dikey ivme (toprak ve çamurda sert tümsek) ya da darbe
  let yOnce = null, vyOnce = 0, dusBekle = 0;
  function guncelle(dt) {
    const araba = d.araba, uygun = ARACLAR.has(araba?.tur), surulen = ctx.kip.aktifAd === 'arac';
    if (surulen && !uygun && !is) { isAcik = false; oncelikKoy = null; } // taşıma aracından başka bir aracı sürmeye başlayınca iş kapanır (tahtadan sonra araca yürünebilir)
    const aktif = uygun && surulen && isAcik;
    if (aktif !== aktifti) { aktifti = aktif; if (aktif && !is) bildir(`${araba.tur === 'kamyonet' ? 'Kamyonet' : 'Panelvan'}: köyden kasabaya ürün taşıma işleri üst kartta`); }
    if (is && araba.model !== is.model) { birak('Araç değişti: taşıma işi bırakıldı'); }
    if (!uygun && ozetSure > 0) { ozetSure = 0; ozet = null; kart.gizle(); }
    if (ozetSure > 0) {
      ozetSure -= dt;
      if (ozet) kart.yaz(`<b style="color:#ffe7a8">Taşıma tamam</b> · ${ozet.koy} → ${ozet.yer}<br>${ozet.kalan}/${ozet.say} ${ozet.urun} · ${TL(ozet.ucret)} · ${ozet.dk} dk`);
      if (ozetSure <= 0) { ozetSure = 0; ozet = null; }
      return;
    }
    if (!aktif && !is) { kart.gizle(); return; }
    if (!is) {
      teklifler ??= teklifUret(s.x, s.z, 3, oncelikKoy);
      if (!teklifler.length) { teklifler = null; kart.yaz(`<b style="color:#ffe7a8">Ürün taşıma</b><br>${ctx.koyler ? 'Uygun iş yok' : 'Köy verisi yükleniyor…'}`); return; }
      for (let i = 0; i < 3; i++) if (girdi.tusuAldi?.('Digit' + (i + 1))) { teklifKabul(i); return; }
      kart.yaz(`<b style="color:#ffe7a8">Ürün taşıma · iş seç</b> <small>(1/2/3)</small><br>` + teklifler.map((t, i) => dugme('teklif' + i, `${i + 1}) ${t.koy.ad}: ${t.say} ${t.urun.kisa} → ${t.teslim.ad} · ~${TL(t.ucret)}`)).join('<br>') + `<br>${dugme('yenile', 'Başka işler')}`);
      return;
    }
    // sarsıntı (yüklüyken, sürerken)
    if (is.asama === 'teslim' && surulen) {
      const y = s.y; if (yOnce === null) yOnce = y;
      const vy = (y - yOnce) / Math.max(dt, 1e-3), ay = (vy - vyOnce) / Math.max(dt, 1e-3); yOnce = y; vyOnce = vy;
      dusBekle -= dt;
      const tur = zemin.zeminTuru?.(s.x, s.z) ?? 'asfalt', toprakta = tur !== 'asfalt';
      if (dusBekle <= 0 && ((toprakta && Math.abs(s.hiz) > 7 && Math.abs(ay) > 32) || (s.sonDarbe ?? 0) > 0.8)) { dusur(); dusBekle = 1.6; }
    } else { yOnce = null; vyOnce = 0; }
    const hedef = is.asama === 'alis' ? is.ev.dur : is.teslim;
    rota.guncelle(dt, s.x, s.z, hedef.x, hedef.z);
    isaret.goster(hedef.x, yuzey(hedef.x, hedef.z), hedef.z); isaret.nabiz(dt);
    const kalan = Math.hypot(hedef.x - s.x, hedef.z - s.z), durdu = surulen && kalan < 13 && Math.abs(s.hiz) < 1.0 && ARACLAR.has(araba.tur);
    if (durdu) { is.sure += dt; if (is.sure >= 3) { if (is.asama === 'alis') yuklendi(); else teslimEt(); return; } } else is.sure = 0;
    const islem = durdu ? ` · ${is.asama === 'alis' ? 'Yükleniyor' : 'Boşaltılıyor'} %${Math.round((is.sure / 3) * 100)}` : '';
    if (is.asama === 'alis') kart.yaz(`<b style="color:#ffe7a8">Taşıma · ALIŞ</b> · ${is.koy.ad}, ev ${is.ev.no} · ${KM(rota.kalan() || kalan)}${islem}<br>${is.say} ${is.urun.ad} (${is.kg} kg) → ${is.teslim.ad} · ~${TL(is.ucret)} ${dugme('birak', 'Bırak')}`);
    else kart.yaz(`<b style="color:#ffe7a8">Taşıma · TESLİM</b> · ${is.teslim.ad} · ${KM(rota.kalan() || kalan)}${islem}<br>Yük ${is.kalan}/${is.say} ${is.urun.kisa} · ~${TL(Math.round(is.ucret * is.kalan / is.say))} · toprak yolda yavaş git ${dugme('birak', 'Bırak')}`);
  }

  return {
    guncelle,
    rota: () => (is ? rota.noktalar : null),
    birak: () => birak(null),
    isAc(koyId = null) { isAcik = true; oncelikKoy = koyId; teklifler = null; }, // hal / köy iş tahtasından
    isKapat() { isAcik = false; oncelikKoy = null; },
    // deneme kancaları (araclar/meslek-dene.mjs)
    durum: () => ({ isAcik, aktif: aktifti, teklif: teklifler?.map((t) => ({ koy: t.koy.ad, urun: t.urun.kisa, say: t.say, teslim: t.teslim.ad, ucret: t.ucret })) ?? null, is: is ? { asama: is.asama, koy: is.koy.ad, ev: is.ev, teslim: is.teslim, kalan: is.kalan, say: is.say, ucret: is.ucret, agirlik: Math.round(s.oz.agirlik) } : null, ozet }),
    teklifSec: (i) => teklifKabul(i),
    sarsinti: () => dusur(),
  };
}
