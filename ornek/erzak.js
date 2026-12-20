// Kış erzağı (omurga işi 5a, 4x4 ile): kasabadaki Kış deposundan 4x4'e erzak, odun ya da ilaç yüklenir; karla kapanan dağ
// köyünün (1.950 m üstü, 28 köy) iş tahtasına teslim edilir. Yalnız kışın açıktır (hava mevsimi 'kis').
//   - Depo panosunda "Başla" (is-noktasi.js) → 4x4'teyken üst kartta üç sipariş (1/2/3 ya da düğme); köy tahtasından
//     "Başla" depoya yön verir ve o köyün siparişini ilk sıraya koyar.
//   - Depoda dur, F ile yükle; yük tavan bagajında görünür, 4x4 ağırlaşır (kis-fizik.js: yalnız kütle/güç).
//   - Köy tahtasının yanında dur, F ile teslim et. Rota mini haritada, hedefte parlayan halka.
//   erzak: un çuvalı + koli, 350 kg · odun: 14 kütük, 600 kg; sert sarsıntıda üstten kütük düşer, ücret kalan yüke göre
//   ilaç: tavanda iki soğutucu kutu, 20 kg; süreli (ortalama 30 km/sa + 5 dk): vaktinde ×1,5, geç kalınca ×0,5
// Ücret: (500 ₺ + 80 ₺ × yol km) × tür çarpanı (odun 1,2); yol km = düz uzaklık × 1,3 (tasima.js ile aynı ölçek).
// Çizim: yük tek InstancedMesh (kutu ya da kütük, ≤ 18 örnek, ≤ 500 üçgen); depodaki yığın iki InstancedMesh.
import * as THREE from './lib/three.module.js';
import { AYAR } from './sahne.js';
import { TL, KM, kartKur, dugme, isaretKur, rotaTakipKur } from './meslek-ortak.js';
import { sarsintiOlcer, YUKLER, yolKm, erzakUcret, ilacSuresi, ILAC_PRIM, ILAC_GEC } from './kis-fizik.js';

export { YUKLER, yolKm, erzakUcret, ilacSuresi, ILAC_PRIM, ILAC_GEC }; // veri kis-fizik.js'te (tarayıcısız denenir)
const ISLEM_SN = 3; // F ile yükleme / boşaltma süresi
const YAKIN = 15;   // depo ve tahta yanında durma uzaklığı (m)
const ODUN_EN_AZ = 0.4; // odunun en çok %60'ı düşer

// ---- yük parçaları: 4x4 modelinin koordinatında (x sağ, y yukarı, z ileri). arac-kesif2.js: tavan bagajı yR 1,985;
//      üstünde boş alan x −0,55…0,6, z −1,1…0,42 (arkada bidon ve çanta, solda kürek, sağda kriko); kurtarma tahtalarının
//      üstü y ≈ 2,04. Sıra alttan üste: yükleme ve düşme sırası buna göre. (Bagaj tabanı y 0,65 cam hizasının çok altında
//      kalıyor: içindeki yük dışarıdan görünmez; ilaç da tavanda, bağlı soğutucu kutularda.)
const Y0 = 2.045;
function parcalar(tur) {
  const R = (i) => (((i * 7919) % 97) / 97 - 0.5); // sabit küçük oynama (her seferinde aynı)
  if (tur === 'odun') {
    const L = [], sira = [[6, -0.95], [5, -0.83], [3, -0.59]];
    let y = Y0, i = 0;
    for (let k = 0; k < sira.length; k++) {
      const [n, z0] = sira[k];
      for (let j = 0; j < n; j++, i++) {
        const cap = 0.19 + R(i) * 0.05;
        L.push({ x: R(i + 3) * 0.08, y: y + cap / 2, z: z0 + j * 0.24, sx: 1.02 + R(i + 5) * 0.12, sy: cap, sz: cap, ry: R(i + 9) * 0.12, renk: 0.86 + R(i + 11) * 0.28 });
      }
      y += 0.175;
    }
    return { geo: 'kutuk', L };
  }
  if (tur === 'ilac') { // tavanda iki soğutucu kutu (beyaz gövde, mavi kapak, kırmızı şerit), turuncu spanzetle bağlı
    const L = [];
    for (const x of [0.27, -0.27]) {
      L.push({ x, y: Y0 + 0.17, z: -0.45, sx: 0.5, sy: 0.34, sz: 0.62, ry: 0, renk: '#eef1f2' });
      L.push({ x, y: Y0 + 0.365, z: -0.45, sx: 0.52, sy: 0.05, sz: 0.64, ry: 0, renk: '#2f6fb3' });
      L.push({ x, y: Y0 + 0.24, z: -0.45, sx: 0.505, sy: 0.05, sz: 0.625, ry: 0, renk: '#c8322b' });
    }
    for (const z of [-0.62, -0.28]) {
      L.push({ x: 0, y: Y0 + 0.396, z, sx: 1.06, sy: 0.012, sz: 0.05, ry: 0, renk: '#d0611c' });
      for (const s of [1, -1]) L.push({ x: s * 0.528, y: Y0 + 0.2, z, sx: 0.012, sy: 0.4, sz: 0.05, ry: 0, renk: '#d0611c' });
    }
    return { geo: 'kutu', L };
  }
  const L = [];
  for (const z of [-0.72, -0.02]) for (const x of [0.27, -0.27]) { const i = L.length; L.push({ x: x + R(i) * 0.03, y: Y0 + 0.11 + R(i + 1) * 0.02, z, sx: 0.46, sy: 0.22 + R(i + 2) * 0.03, sz: 0.64, ry: R(i) * 0.14, rz: R(i + 3) * 0.08, renk: '#d8cbb0', ton: 0.86 + (i % 3) * 0.07 }); } // un çuvalı
  for (const z of [-0.62, -0.12]) for (const x of [0.24, -0.24]) { const i = L.length; L.push({ x, y: Y0 + 0.37, z, sx: 0.4, sy: 0.3, sz: 0.4, ry: R(i + 4) * 0.1, renk: '#a77b4f', ton: 0.9 + (i % 2) * 0.12 }); } // koli
  for (const z of [-0.62, -0.12]) { // turuncu spanzet: üstten ve iki yandan
    L.push({ x: 0, y: Y0 + 0.526, z, sx: 1.08, sy: 0.012, sz: 0.05, ry: 0, renk: '#d0611c' });
    for (const s of [1, -1]) L.push({ x: s * 0.54, y: Y0 + 0.26, z, sx: 0.012, sy: 0.53, sz: 0.05, ry: 0, renk: '#d0611c' });
  }
  return { geo: 'kutu', L };
}

// ---- ortak geometri: renk özniteliği (kütükte uç kesitleri açık, kabuk koyu) × örnek rengi ----
const _geo = {};
function geometri(tur, mobil) {
  const k = tur + (mobil ? 'm' : '');
  if (_geo[k]) return _geo[k];
  let g;
  if (tur === 'kutuk') {
    g = new THREE.CylinderGeometry(0.5, 0.5, 1, mobil ? 7 : 9, 1).rotateZ(Math.PI / 2);
    const n = g.attributes.normal, c = new Float32Array(n.count * 3), kabuk = new THREE.Color('#6b4a2e'), uc = new THREE.Color('#d8b57e');
    for (let i = 0; i < n.count; i++) { const r = Math.abs(n.getX(i)) > 0.9 ? uc : kabuk; c.set([r.r, r.g, r.b], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  } else {
    g = new THREE.BoxGeometry(1, 1, 1);
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3));
  }
  return (_geo[k] = g);
}
let _mat = null;
const malzeme = () => (_mat ??= new THREE.MeshLambertMaterial({ vertexColors: true }));
const _o = new THREE.Object3D(), _c = new THREE.Color();
function orneklerKur(tur, L, mobil, ad) {
  const m = new THREE.InstancedMesh(geometri(tur, mobil), malzeme(), L.length);
  m.name = ad; m.castShadow = !mobil; m.receiveShadow = true; m.frustumCulled = false;
  L.forEach((p, i) => {
    _o.position.set(p.x, p.y, p.z); _o.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0); _o.scale.set(p.sx, p.sy, p.sz); _o.updateMatrix();
    m.setMatrixAt(i, _o.matrix);
    if (typeof p.renk === 'number') _c.setScalar(p.renk); else _c.set(p.renk ?? '#ffffff');
    if (p.ton) _c.multiplyScalar(p.ton);
    m.setColorAt(i, _c);
  });
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
  return m;
}

export function erzakKur(ctx, { bildir = () => {} } = {}) {
  const { sahne, zemin } = ctx, mobil = !!AYAR.mobil;
  const IN = () => ctx.isNoktalari, A = () => ctx.arazi;
  const yuzey = (x, z) => (zemin.yuzeyY ? zemin.yuzeyY(x, z) : zemin.y(x, z));
  const kisMi = () => { const m = ctx.hava?.durum?.()?.mevsim; return !m || m === 'kis'; };
  const depo = () => IN()?.bul?.('kasaba:kis') ?? null;
  const kisKoyleri = () => (IN()?.noktalar?.() ?? []).filter((n) => n.tur === 'koy' && n.isler.includes('kis'));

  const kart = kartKur('erzakKart', (e) => { if (e === 'birak') birak('Kış erzağı işi bırakıldı'); else if (e.startsWith('teklif')) teklifKabul(+e.slice(6)); else if (e === 'yenile') teklifler = null; });
  const isaret = isaretKur(sahne, { renk: '#8fd0ff', ad: 'erzak_hedef' });
  const rota = rotaTakipKur(ctx, { mobil });
  const dusenGrup = new THREE.Group(); dusenGrup.name = 'erzak_dusen'; sahne.add(dusenGrup);
  let isAcik = false, oncelik = null, teklifler = null, is = null, ozet = null, ozetSure = 0;

  // ---- siparişler: üç köy, üç ayrı yük türü (ilk sıra köy tahtasından gelindiyse o köy) ----
  function teklifUret() {
    const d = depo(), K = kisKoyleri(); if (!d || !K.length) return [];
    const turler = Object.keys(YUKLER).sort(() => Math.random() - 0.5), secilen = [];
    if (oncelik) { const k = K.find((n) => n.id === oncelik); if (k) secilen.push(k); }
    for (let i = 0; secilen.length < 3 && i < 40; i++) { const k = K[Math.floor(Math.random() * K.length)]; if (!secilen.includes(k)) secilen.push(k); }
    return secilen.map((k, i) => {
      const tur = turler[i % turler.length], km = yolKm(d.x, d.z, k.x, k.z);
      return { koy: { id: k.id, ad: k.ad }, tur, km, ucret: erzakUcret(km, tur), limit: YUKLER[tur].sureli ? ilacSuresi(km) : null };
    });
  }
  const teklifYazi = (t, i) => {
    const Y = YUKLER[t.tur];
    return `${i + 1}) ${t.koy.ad}: ${Y.ikon} ${Y.ad} ${Y.kg} kg · ${KM(t.km * 1000)} · ` + (t.limit ? `${Math.round(t.limit / 60)} dk içinde ~${TL(t.ucret * ILAC_PRIM)}` : `~${TL(t.ucret)}`);
  };

  // ---- yük görünüşü (4x4 modelinin çocuğu) ----
  function yukGoster(sayi) {
    if (!is) return;
    const m = A()?.model; if (!m) return;
    if (!is.mesh) { const P = parcalar(is.tur); is.mesh = orneklerKur(P.geo, P.L, mobil, 'erzak_yuk'); is.parca = P; m.grup.add(is.mesh); }
    is.mesh.count = Math.max(0, Math.min(is.parca.L.length, sayi));
  }
  // kaç parça görünür: odunda kalan kütük; erzakta yükleme/boşaltma oranı (spanzet en son)
  const parcaSay = () => (is.tur === 'odun' ? is.kalan : is.parca?.L.length ?? 0);
  function yukKaldir() { if (is?.mesh) { is.mesh.removeFromParent(); is.mesh.dispose(); is.mesh = null; } A()?.yukAyarla?.('erzak', 0); }

  function teklifKabul(i) {
    const t = teklifler?.[i]; if (!t || is) return;
    if (ctx.kurtarma?.mesgul?.()) { bildir('Önce elindeki kurtarma işini bitir'); return; }
    is = { ...t, asama: 'yukleme', islem: -1, kalan: t.tur === 'odun' ? 14 : 1, say: t.tur === 'odun' ? 14 : 1, gecen: 0, mesh: null, parca: null };
    teklifler = null; rota.temizle();
    bildir(`Sipariş alındı: ${YUKLER[t.tur].uzun} → ${t.koy.ad}. Kış deposunda dur, F ile yükle`);
  }
  function temizle() {
    yukKaldir();
    for (const c of [...dusenGrup.children]) { c.removeFromParent(); c.dispose?.(); }
    is = null; rota.temizle(); isaret.gizle();
  }
  function birak(neden) { temizle(); if (neden) bildir(neden); }

  function yuklendi() {
    is.asama = 'teslim'; is.islem = -1; rota.temizle();
    yukGoster(parcaSay());
    A()?.yukAyarla?.('erzak', YUKLER[is.tur].kg * (is.kalan / is.say));
    bildir(`Yüklendi: ${YUKLER[is.tur].uzun} (${YUKLER[is.tur].kg} kg) → ${is.koy.ad}${is.limit ? ` · ${Math.round(is.limit / 60)} dk içinde yetiştir` : ''}`);
  }
  function dusur() { // sert sarsıntı: üstteki kütük yola düşer
    if (!is || is.tur !== 'odun' || is.asama !== 'teslim' || is.kalan <= Math.ceil(is.say * ODUN_EN_AZ)) return false;
    is.kalan--;
    const p = is.parca.L[is.kalan];
    yukGoster(is.kalan);
    A()?.yukAyarla?.('erzak', YUKLER.odun.kg * (is.kalan / is.say));
    const s = A().surus, fx = Math.sin(s.yon), fz = Math.cos(s.yon), x = s.x - fx * 3.4 + (Math.random() - 0.5) * 1.6, z = s.z - fz * 3.4 + (Math.random() - 0.5) * 1.6;
    const m = orneklerKur('kutuk', [{ ...p, x: 0, y: p.sy / 2 - 0.03, z: 0, ry: Math.random() * 3 }], mobil, 'erzak_dusen_kutuk');
    m.position.set(x, yuzey(x, z), z); dusenGrup.add(m);
    while (dusenGrup.children.length > 10) { const c = dusenGrup.children[0]; c.removeFromParent(); c.dispose?.(); }
    bildir(`Bir kütük düştü! (${is.kalan}/${is.say}) Toprak yolda yavaş git`);
    return true;
  }
  function teslimEt() {
    let ucret = is.ucret * (is.kalan / is.say), not = '';
    if (is.limit) { const vakit = is.gecen <= is.limit; ucret *= vakit ? ILAC_PRIM : ILAC_GEC; not = vakit ? ' (vaktinde: prim)' : ' (geç kaldın: yarı ücret)'; }
    if (is.tur === 'odun' && is.kalan < is.say) not = ` (${is.say - is.kalan} kütük yolda düştü)`;
    ucret = Math.round(ucret / 5) * 5;
    ctx.ekonomi?.kazan(ucret, 'kis');
    ozet = { koy: is.koy.ad, tur: is.tur, ucret, dk: Math.max(1, Math.round(is.gecen / 60)), not };
    ozetSure = 7;
    bildir(`Teslim edildi: ${is.koy.ad} · ${TL(ucret)}${not}`);
    temizle();
  }

  // ---- hedef ve F: depoda yükle, tahtada teslim et (4x4 yavaşken F inmek yerine bunu yapar) ----
  const hedef = () => (is?.asama === 'yukleme' ? depo() : is ? IN()?.bul?.(is.koy.id) : null);
  const yakinda = () => {
    const h = hedef(), s = A()?.surus; if (!h || !s || ctx.kip.aktifAd !== 'arazi') return false;
    return Math.hypot(h.x - s.x, h.z - s.z) < YAKIN && Math.abs(s.hiz) < 1;
  };
  A()?.fOzelEkle?.(() => {
    if (!is || is.islem >= 0 || !yakinda()) return null;
    return { yazi: is.asama === 'yukleme' ? `F · Yükle: ${YUKLER[is.tur].uzun}` : `F · Teslim et: ${is.koy.ad}`, eylem: () => { is.islem = 0; } };
  });

  const sarsinti = sarsintiOlcer(); // kis-fizik.js: toprakta hızlıyken tampona sert vuruş ya da çarpma (araclar/kis-is-fizik.mjs ayarlar)

  function guncelle(dt) {
    const s = A()?.surus, surulen = ctx.kip.aktifAd === 'arazi';
    if (ozetSure > 0) {
      ozetSure -= dt;
      if (ozet) kart.yaz(`<b style="color:#ffe7a8">Kış erzağı tamam</b> · ${ozet.koy}<br>${YUKLER[ozet.tur].ikon} ${YUKLER[ozet.tur].uzun} · ${TL(ozet.ucret)} · ${ozet.dk} dk${ozet.not}`);
      if (ozetSure <= 0) { ozetSure = 0; ozet = null; kart.gizle(); }
      return;
    }
    if (!is) {
      if (isAcik && !kisMi()) { isAcik = false; teklifler = null; bildir('Kış bitti: Kış deposu kapandı'); }
      if (!isAcik || !surulen || !s || ctx.kurtarma?.mesgul?.()) { kart.gizle(); return; }
      teklifler ??= teklifUret();
      if (!teklifler.length) { teklifler = null; kart.yaz(`<b style="color:#ffe7a8">Kış erzağı</b><br>${ctx.koyler ? 'Kış deposu bulunamadı' : 'Köy verisi yükleniyor…'}`); return; }
      for (let i = 0; i < 3; i++) if (ctx.girdi?.tusuAldi?.('Digit' + (i + 1))) { teklifKabul(i); return; }
      kart.yaz(`<b style="color:#ffe7a8">Kış erzağı · sipariş seç</b> <small>(1/2/3)</small><br>` + teklifler.map((t, i) => dugme('teklif' + i, teklifYazi(t, i))).join('<br>') + `<br>${dugme('yenile', 'Başka siparişler')}`);
      return;
    }
    is.gecen += dt;
    const h = hedef(); if (!h) { birak('Hedef bulunamadı: iş bırakıldı'); return; }
    const k = surulen && s ? s : ctx.kip.konum?.() ?? s;
    rota.guncelle(dt, k.x, k.z, h.x, h.z);
    isaret.goster(h.x, yuzey(h.x, h.z), h.z); isaret.nabiz(dt);
    if (is.asama === 'teslim' && is.tur === 'odun' && surulen && s) { if (sarsinti.adim(dt, s, A().tampon ?? 0)) dusur(); } else sarsinti.sifirla();
    // F ile başlayan yükleme/boşaltma: durdukça ilerler, kımıldayınca yarıda kalır
    if (is.islem >= 0) {
      if (!yakinda()) { is.islem = -1; yukGoster(is.asama === 'teslim' ? parcaSay() : 0); bildir(is.asama === 'yukleme' ? 'Yükleme yarıda kaldı: depoda dur, F' : 'Boşaltma yarıda kaldı: tahtanın yanında dur, F'); }
      else {
        is.islem += dt;
        const p = Math.min(1, is.islem / ISLEM_SN), N = is.tur === 'odun' ? (is.asama === 'yukleme' ? is.say : is.kalan) : is.parca?.L.length ?? parcalar(is.tur).L.length;
        yukGoster(Math.round((is.asama === 'yukleme' ? p : 1 - p) * N));
        if (p >= 1) { if (is.asama === 'yukleme') yuklendi(); else { teslimEt(); return; } }
      }
    }
    const Y = YUKLER[is.tur], kalanM = rota.kalan() || Math.hypot(h.x - k.x, h.z - k.z);
    const islem = is.islem >= 0 ? ` · ${is.asama === 'yukleme' ? 'Yükleniyor' : 'Boşaltılıyor'} %${Math.round(Math.min(1, is.islem / ISLEM_SN) * 100)}` : yakinda() ? ` · <b>F</b> ${is.asama === 'yukleme' ? 'yükle' : 'teslim et'}` : '';
    const sure = is.limit ? (() => { const kal = is.limit - is.gecen, a = Math.abs(Math.round(kal)); return ` · ⏱ ${kal < 0 ? '-' : ''}${Math.floor(a / 60)}:${String(a % 60).padStart(2, '0')}`; })() : '';
    const ucret = Math.round((is.ucret * (is.kalan / is.say) * (is.limit ? (is.gecen <= is.limit ? ILAC_PRIM : ILAC_GEC) : 1)) / 5) * 5;
    if (is.asama === 'yukleme') kart.yaz(`<b style="color:#ffe7a8">Kış erzağı · YÜKLEME</b> · Kış deposu · ${KM(kalanM)}${islem}<br>${Y.ikon} ${Y.uzun} → ${is.koy.ad} · ~${TL(ucret)}${sure} ${dugme('birak', 'Bırak')}`);
    else kart.yaz(`<b style="color:#ffe7a8">Kış erzağı · TESLİM</b> · ${is.koy.ad} iş tahtası · ${KM(kalanM)}${islem}<br>${Y.ikon} ${is.tur === 'odun' ? `${is.kalan}/${is.say} kütük` : Y.uzun} · ~${TL(ucret)}${sure}${is.tur === 'odun' ? ' · toprakta yavaş git' : ''} ${dugme('birak', 'Bırak')}`);
  }

  // ---- depodaki yığın: palet üstünde çuvallar ve koliler, yanında kütük istifi (tahtanın yanında) ----
  let depoYigin = null;
  function depoKur() {
    const d = depo(); if (!d || depoYigin) return;
    const g = new THREE.Group(); g.name = 'kis_deposu_yigin';
    const K = [{ x: 0, y: 0.07, z: 0, sx: 1.25, sy: 0.14, sz: 1.05, renk: '#8a6a45' }, { x: 1.45, y: 0.07, z: 0.1, sx: 1.25, sy: 0.14, sz: 1.05, renk: '#7c5e3d' }];
    for (let k = 0; k < 2; k++) for (const x of [-0.3, 0.3]) for (const z of [-0.26, 0.26]) K.push({ x, y: 0.14 + 0.12 + k * 0.24, z, sx: 0.55, sy: 0.23, sz: 0.48, ry: (x + z + k) * 0.1, renk: '#d8cbb0' });
    for (const x of [1.25, 1.65]) for (const z of [-0.2, 0.3]) K.push({ x, y: 0.14 + 0.17, z, sx: 0.4, sy: 0.33, sz: 0.42, ry: x * 0.2, renk: '#a77b4f' });
    const L = [];
    for (let r = 0; r < 3; r++) for (let j = 0; j < 6 - r; j++) L.push({ x: -1.4 - r * 0.0, y: 0.11 + r * 0.19, z: -0.6 + j * 0.23 + r * 0.115, sx: 1.05, sy: 0.21, sz: 0.21, ry: Math.PI / 2 + (j - r) * 0.03, renk: 0.85 + ((j * 3 + r) % 5) * 0.06 });
    g.add(orneklerKur('kutu', K, mobil, 'kis_deposu_kutu'), orneklerKur('kutuk', L, mobil, 'kis_deposu_kutuk'));
    // yer: tahtanın çevresinde (3,5–7 m) yoldan, kaldırımdan (bank, direk) ve binadan uzak, düz bir yer (yığın ~3,6 × 1,6 m;
    // 1,5 m payla). Önce tahtanın arkası (yüzü yola/meydana bakar), sonra yanları.
    const yon = d.yon ?? 0, dz = ctx.d?.dizin;
    let en = null;
    for (const r of [4.5, 5.5, 7, 3.5]) for (let i = 0; i < 16 && !en; i++) {
      const a = yon + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8), px = d.x + Math.sin(a) * r, pz = d.z + Math.cos(a) * r;
      const ux = Math.cos(yon), uz = -Math.sin(yon); // yığının uzun ekseni tahtaya koşut
      const kose = [[0, 0], [2.1, 1.1], [-2.1, 1.1], [2.1, -1.1], [-2.1, -1.1], [3.4, 2.4], [-3.4, 2.4], [3.4, -2.4], [-3.4, -2.4]].map(([u, w]) => [px + ux * u + uz * w, pz + uz * u - ux * w]);
      if (kose.some(([x, z]) => zemin.yolUstunde?.(x, z) || zemin.yayaMi?.(x, z) || zemin.engelMi?.(x, z) || dz?.icinde?.(x, z))) continue;
      const ys = kose.slice(0, 5).map(([x, z]) => yuzey(x, z)), fark = Math.max(...ys) - Math.min(...ys);
      if (fark < 0.25) { en = { px, pz, fark, y: Math.min(...ys) }; break; }
    }
    if (!en) { const px = d.x - Math.sin(yon) * 4, pz = d.z - Math.cos(yon) * 4; en = { px, pz, y: yuzey(px, pz) }; } // tahtanın arkası
    g.position.set(en.px, en.y - 0.02, en.pz); g.rotation.y = yon;
    sahne.add(g); depoYigin = g;
  }

  return {
    guncelle,
    depoKur,
    rota: () => (is ? rota.noktalar : null),
    // iş tahtasından (is-noktasi.js): kasaba deposu siparişleri açar; köy tahtası depoya yön verir, o köyü ilk sıraya koyar
    isAc(n) {
      if (is) { bildir('Önce elindeki kış erzağı işini bitir (ya da üst karttan bırak)'); return false; }
      if (!kisMi()) { bildir('Kış erzağı yalnız kışın: yollar karla kapanınca açılır'); return false; }
      isAcik = true; teklifler = null; oncelik = n?.tur === 'koy' ? n.id : null; ctx.kurtarma?.isKapat?.(); // kurtarma çağrıları kapanır (iki kart üst üste binmesin)
      const d = depo();
      if (n?.tur === 'koy') {
        if (d) ctx.nav?.hedefAyarla?.({ x: d.x, z: d.z, ad: 'Kış deposu (kasaba)' });
        bildir(`Kış erzağı: kasabadaki Kış deposunda 4x4'e yükle; ${n.ad} siparişi ilk sırada`);
      } else bildir(ctx.kip.aktifAd === 'arazi' ? 'Kış deposu: siparişler üst kartta (1/2/3)' : "Kış deposu: 4x4'üne bin, siparişler üst kartta (1/2/3)");
      return true;
    },
    birak: () => birak(null),
    isKapat() { isAcik = false; teklifler = null; },
    mesgul: () => !!is,
    // deneme kancaları (araclar/erzak-dene.mjs)
    durum: () => ({
      isAcik, kis: kisMi(), teklif: teklifler?.map((t) => ({ koy: t.koy.ad, id: t.koy.id, tur: t.tur, km: Math.round(t.km * 10) / 10, ucret: t.ucret, limit: t.limit })) ?? null,
      is: is ? { asama: is.asama, koy: is.koy.ad, id: is.koy.id, tur: is.tur, kalan: is.kalan, say: is.say, ucret: is.ucret, gecen: Math.round(is.gecen), limit: is.limit, islem: is.islem, gorunen: is.mesh?.count ?? 0, yuk: A()?.yuk ?? 0, agirlik: Math.round(A()?.surus?.oz.agirlik ?? 0), yakin: yakinda() } : null,
      ozet, dusen: dusenGrup.children.length,
    }),
    teklifSec: (i) => teklifKabul(i),
    sarsinti: () => dusur(),
    sureEkle: (sn) => { if (is) is.gecen += sn; }, // ilaç süresi denemesi
  };
}
